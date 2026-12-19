package billing

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iosifidis/vetcloud/internal/auth"
	"github.com/iosifidis/vetcloud/internal/db"
	"github.com/iosifidis/vetcloud/internal/helpers"
	"github.com/iosifidis/vetcloud/internal/middleware"
)

type Handler struct {
	defaultPool *pgxpool.Pool
}

func (h *Handler) getPool(r *http.Request) *pgxpool.Pool {
	if pool := middleware.TenantPoolFromContext(r.Context()); pool != nil {
		return pool
	}
	return h.defaultPool
}

func (h *Handler) getQueries(r *http.Request) *db.Queries {
	return db.New(h.getPool(r))
}

func RegisterRoutes(r chi.Router, pool *pgxpool.Pool, authSvc *auth.Service) {
	h := &Handler{defaultPool: pool}

	r.Route("/api/invoices", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))

		r.Get("/", h.List)
		r.Post("/", h.Create)
		r.Get("/{id}", h.GetByID)
		r.Post("/{id}/payments", h.AddPayment)
		r.Put("/{id}/cancel", h.Cancel)
		r.Put("/{id}/mydata-ready", h.MarkMyDataReady)
	})
}

type invoiceItemInput struct {
	Description string  `json:"description"`
	Quantity    float64 `json:"quantity"`
	UnitPrice   float64 `json:"unitPrice"`
}

type createInvoiceRequest struct {
	ClientID      int64              `json:"clientId"`
	PatientID     *int64             `json:"patientId"`
	AppointmentID *int64             `json:"appointmentId"`
	DocumentType  string             `json:"documentType"`
	IssueDate     string             `json:"issueDate"`
	VatRate       *float64           `json:"vatRate"`
	Notes         string             `json:"notes"`
	Items         []invoiceItemInput `json:"items"`
}

type paymentRequest struct {
	Amount float64 `json:"amount"`
	Method string  `json:"method"`
	Notes  string  `json:"notes"`
}

type invoiceItemResponse struct {
	ID          int64   `json:"id"`
	Description string  `json:"description"`
	Quantity    float64 `json:"quantity"`
	UnitPrice   float64 `json:"unitPrice"`
	LineTotal   float64 `json:"lineTotal"`
}

type paymentResponse struct {
	ID        int64   `json:"id"`
	InvoiceID int64   `json:"invoiceId"`
	Amount    float64 `json:"amount"`
	Method    string  `json:"method"`
	PaidAt    string  `json:"paidAt"`
	Notes     string  `json:"notes"`
}

type invoiceResponse struct {
	ID            int64                 `json:"id"`
	InvoiceNumber string                `json:"invoiceNumber"`
	ClientID      int64                 `json:"clientId"`
	PatientID     *int64                `json:"patientId,omitempty"`
	AppointmentID *int64                `json:"appointmentId,omitempty"`
	DocumentType  string                `json:"documentType"`
	IssueDate     string                `json:"issueDate"`
	Subtotal      float64               `json:"subtotal"`
	VatRate       float64               `json:"vatRate"`
	VatAmount     float64               `json:"vatAmount"`
	TotalAmount   float64               `json:"totalAmount"`
	Status        string                `json:"status"`
	MydataStatus  string                `json:"mydataStatus"`
	MydataMark    string                `json:"mydataMark,omitempty"`
	Notes         string                `json:"notes"`
	ClientName    string                `json:"clientName,omitempty"`
	ClientAfm     string                `json:"clientAfm,omitempty"`
	ClientAddress string                `json:"clientAddress,omitempty"`
	PatientName   string                `json:"patientName,omitempty"`
	Items         []invoiceItemResponse `json:"items,omitempty"`
	Payments      []paymentResponse     `json:"payments,omitempty"`
	CreatedAt     string                `json:"createdAt"`
	UpdatedAt     string                `json:"updatedAt"`
}

type computedLineItem struct {
	Description string
	Quantity    float64
	UnitPrice   float64
	LineTotal   float64
}

func round2(v float64) float64 {
	return math.Round(v*100) / 100
}

// CalculateTotals computes line totals, subtotal, VAT amount, and grand total rounded to 2 decimal places.
func CalculateTotals(items []invoiceItemInput, vatRate float64) (float64, float64, float64, []computedLineItem) {
	computed := make([]computedLineItem, len(items))
	var subtotal float64
	for i, item := range items {
		lineTotal := round2(item.Quantity * item.UnitPrice)
		computed[i] = computedLineItem{
			Description: strings.TrimSpace(item.Description),
			Quantity:    item.Quantity,
			UnitPrice:   item.UnitPrice,
			LineTotal:   lineTotal,
		}
		subtotal += lineTotal
	}
	subtotal = round2(subtotal)
	vatAmount := round2(subtotal * (vatRate / 100.0))
	totalAmount := round2(subtotal + vatAmount)
	return subtotal, vatAmount, totalAmount, computed
}

func validateCreateInvoiceRequest(req *createInvoiceRequest) string {
	if req.ClientID <= 0 {
		return "clientId is required"
	}
	if req.DocumentType == "" {
		req.DocumentType = "RECEIPT"
	}
	if req.DocumentType != "RECEIPT" && req.DocumentType != "INVOICE" {
		return "documentType must be RECEIPT or INVOICE"
	}
	if req.VatRate != nil && *req.VatRate < 0 {
		return "vatRate cannot be negative"
	}
	if len(req.Items) == 0 {
		return "at least one line item is required"
	}
	for _, it := range req.Items {
		if strings.TrimSpace(it.Description) == "" {
			return "each item must have a description"
		}
		if it.Quantity <= 0 {
			return "item quantity must be positive"
		}
		if it.UnitPrice < 0 {
			return "item unitPrice cannot be negative"
		}
	}
	return ""
}

func validatePaymentRequest(req *paymentRequest) string {
	if req.Amount <= 0 {
		return "amount must be positive"
	}
	req.Method = strings.ToUpper(strings.TrimSpace(req.Method))
	switch req.Method {
	case "CASH", "POS", "BANK_TRANSFER":
	default:
		return "invalid payment method (must be CASH, POS, or BANK_TRANSFER)"
	}
	return ""
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	statusFilter := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("status")))
	clientIDStr := strings.TrimSpace(r.URL.Query().Get("clientId"))
	var clientIDFilter int64
	if clientIDStr != "" {
		parsed, err := strconv.ParseInt(clientIDStr, 10, 64)
		if err != nil {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "invalid clientId",
			})
			return
		}
		clientIDFilter = parsed
	}

	rows, err := h.getQueries(r).ListInvoices(r.Context())
	if err != nil {
		log.Printf("ERROR: list invoices: %v", err)
		middleware.RespondError(w, err)
		return
	}

	result := make([]invoiceResponse, 0, len(rows))
	for _, row := range rows {
		if statusFilter != "" && row.Status != statusFilter {
			continue
		}
		if clientIDFilter > 0 && row.ClientID != clientIDFilter {
			continue
		}
		resp := mapInvoice(&row.Invoice)
		resp.ClientName = row.ClientName
		resp.ClientAfm = helpers.TextVal(row.ClientAfm)
		resp.PatientName = row.PatientName
		result = append(result, resp)
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

func (h *Handler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid invoice ID",
		})
		return
	}

	queries := h.getQueries(r)
	row, err := queries.GetInvoiceByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "invoice not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	items, err := queries.ListInvoiceItems(r.Context(), id)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}
	payments, err := queries.ListInvoicePayments(r.Context(), id)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	resp := mapInvoice(&row.Invoice)
	resp.ClientName = row.ClientName
	resp.ClientAfm = helpers.TextVal(row.ClientAfm)
	resp.ClientAddress = helpers.TextVal(row.ClientAddress)
	resp.PatientName = row.PatientName
	resp.Items = make([]invoiceItemResponse, len(items))
	for i, it := range items {
		resp.Items[i] = invoiceItemResponse{
			ID:          it.ID,
			Description: it.Description,
			Quantity:    it.Quantity,
			UnitPrice:   it.UnitPrice,
			LineTotal:   it.LineTotal,
		}
	}
	resp.Payments = make([]paymentResponse, len(payments))
	for i, p := range payments {
		resp.Payments[i] = paymentResponse{
			ID:        p.ID,
			InvoiceID: p.InvoiceID,
			Amount:    p.Amount,
			Method:    p.Method,
			PaidAt:    helpers.TimeVal(p.PaidAt),
			Notes:     helpers.TextVal(p.Notes),
		}
	}

	middleware.RespondJSON(w, http.StatusOK, resp)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var req createInvoiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if msg := validateCreateInvoiceRequest(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	vatRate := 24.0
	if req.VatRate != nil {
		vatRate = *req.VatRate
	}
	subtotal, vatAmount, totalAmount, computedItems := CalculateTotals(req.Items, vatRate)

	issueDate := helpers.PgDate(req.IssueDate)
	if !issueDate.Valid {
		now := time.Now()
		issueDate = pgtype.Date{Time: now, Valid: true}
	}

	pool := h.getPool(r)
	tx, err := pool.Begin(r.Context())
	if err != nil {
		middleware.RespondError(w, err)
		return
	}
	defer tx.Rollback(r.Context())

	q := db.New(tx)
	docPrefix := "ALP"
	if req.DocumentType == "INVOICE" {
		docPrefix = "INV"
	}
	yearPrefix := fmt.Sprintf("%s-%d-", docPrefix, issueDate.Time.Year())
	count, err := q.CountInvoicesForPrefix(r.Context(), yearPrefix)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}
	invoiceNumber := fmt.Sprintf("%s%04d", yearPrefix, count+1)

	inv, err := q.CreateInvoice(r.Context(), db.CreateInvoiceParams{
		InvoiceNumber: invoiceNumber,
		ClientID:      req.ClientID,
		PatientID:     pgInt8Ptr(req.PatientID),
		AppointmentID: pgInt8Ptr(req.AppointmentID),
		DocumentType:  req.DocumentType,
		IssueDate:     issueDate,
		Subtotal:      subtotal,
		VatRate:       vatRate,
		VatAmount:     vatAmount,
		TotalAmount:   totalAmount,
		Status:        "PENDING",
		MydataStatus:  "NOT_SENT",
		Notes:         helpers.PgText(req.Notes),
	})
	if err != nil {
		log.Printf("ERROR: create invoice: %v", err)
		middleware.RespondError(w, err)
		return
	}

	itemResponses := make([]invoiceItemResponse, len(computedItems))
	for i, ci := range computedItems {
		createdItem, err := q.CreateInvoiceItem(r.Context(), db.CreateInvoiceItemParams{
			InvoiceID:   inv.ID,
			Description: ci.Description,
			Quantity:    ci.Quantity,
			UnitPrice:   ci.UnitPrice,
			LineTotal:   ci.LineTotal,
		})
		if err != nil {
			middleware.RespondError(w, err)
			return
		}
		itemResponses[i] = invoiceItemResponse{
			ID:          createdItem.ID,
			Description: createdItem.Description,
			Quantity:    createdItem.Quantity,
			UnitPrice:   createdItem.UnitPrice,
			LineTotal:   createdItem.LineTotal,
		}
	}

	if err := tx.Commit(r.Context()); err != nil {
		middleware.RespondError(w, err)
		return
	}

	resp := mapInvoice(inv)
	resp.Items = itemResponses
	middleware.RespondJSON(w, http.StatusCreated, resp)
}

func (h *Handler) AddPayment(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid invoice ID",
		})
		return
	}

	var req paymentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}
	if msg := validatePaymentRequest(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	pool := h.getPool(r)
	tx, err := pool.Begin(r.Context())
	if err != nil {
		middleware.RespondError(w, err)
		return
	}
	defer tx.Rollback(r.Context())

	q := db.New(tx)
	inv, err := q.GetInvoiceByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "invoice not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}
	if inv.Status == "CANCELLED" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "cannot pay a cancelled invoice",
		})
		return
	}

	p, err := q.CreatePayment(r.Context(), db.CreatePaymentParams{
		InvoiceID: id,
		Amount:    round2(req.Amount),
		Method:    req.Method,
		Notes:     helpers.PgText(req.Notes),
	})
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	paidSum, err := q.SumPaymentsForInvoice(r.Context(), id)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	updatedInv := &inv.Invoice
	if paidSum+0.001 >= inv.TotalAmount {
		updatedInv, err = q.UpdateInvoiceStatus(r.Context(), id, "PAID")
		if err != nil {
			middleware.RespondError(w, err)
			return
		}
	}

	if err := tx.Commit(r.Context()); err != nil {
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusCreated, map[string]interface{}{
		"invoice": mapInvoice(updatedInv),
		"payment": paymentResponse{
			ID:        p.ID,
			InvoiceID: p.InvoiceID,
			Amount:    p.Amount,
			Method:    p.Method,
			PaidAt:    helpers.TimeVal(p.PaidAt),
			Notes:     helpers.TextVal(p.Notes),
		},
	})
}

func (h *Handler) Cancel(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid invoice ID",
		})
		return
	}

	inv, err := h.getQueries(r).UpdateInvoiceStatus(r.Context(), id, "CANCELLED")
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "invoice not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusOK, mapInvoice(inv))
}

func (h *Handler) MarkMyDataReady(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid invoice ID",
		})
		return
	}

	inv, err := h.getQueries(r).MarkInvoiceMyDataReady(r.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "invoice not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusOK, mapInvoice(inv))
}

func mapInvoice(inv *db.Invoice) invoiceResponse {
	return invoiceResponse{
		ID:            inv.ID,
		InvoiceNumber: inv.InvoiceNumber,
		ClientID:      inv.ClientID,
		PatientID:     helpers.Int8Ptr(inv.PatientID),
		AppointmentID: helpers.Int8Ptr(inv.AppointmentID),
		DocumentType:  inv.DocumentType,
		IssueDate:     helpers.DateVal(inv.IssueDate),
		Subtotal:      inv.Subtotal,
		VatRate:       inv.VatRate,
		VatAmount:     inv.VatAmount,
		TotalAmount:   inv.TotalAmount,
		Status:        inv.Status,
		MydataStatus:  inv.MydataStatus,
		MydataMark:    helpers.TextVal(inv.MydataMark),
		Notes:         helpers.TextVal(inv.Notes),
		CreatedAt:     helpers.TimeVal(inv.CreatedAt),
		UpdatedAt:     helpers.TimeVal(inv.UpdatedAt),
	}
}

func pgInt8Ptr(n *int64) pgtype.Int8 {
	if n == nil {
		return pgtype.Int8{Valid: false}
	}
	return pgtype.Int8{Int64: *n, Valid: true}
}
