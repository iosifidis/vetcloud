package inventory

import (
	"encoding/json"
	"errors"
	"log"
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

const (
	StatusOK           = "OK"
	StatusLowStock     = "LOW_STOCK"
	StatusExpiringSoon = "EXPIRING_SOON"
	StatusExpired      = "EXPIRED"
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

	r.Route("/api/inventory", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))

		r.Get("/", h.List)
		r.Post("/", h.Create)
		r.Put("/{id}", h.Update)
		r.Delete("/{id}", h.Delete)
		r.Post("/{id}/movements", h.AddMovement)
		r.Get("/{id}/movements", h.ListMovements)
	})
}

type itemRequest struct {
	Name              string  `json:"name"`
	Category          string  `json:"category"`
	Sku               string  `json:"sku"`
	Unit              string  `json:"unit"`
	Quantity          int32   `json:"quantity"`
	MinStockThreshold *int32  `json:"minStockThreshold"`
	LotNumber         string  `json:"lotNumber"`
	ExpiryDate        string  `json:"expiryDate"`
	UnitPrice         float64 `json:"unitPrice"`
	Notes             string  `json:"notes"`
}

type itemResponse struct {
	ID                int64   `json:"id"`
	Name              string  `json:"name"`
	Category          string  `json:"category"`
	Sku               string  `json:"sku"`
	Unit              string  `json:"unit"`
	Quantity          int32   `json:"quantity"`
	MinStockThreshold int32   `json:"minStockThreshold"`
	LotNumber         string  `json:"lotNumber"`
	ExpiryDate        string  `json:"expiryDate"`
	UnitPrice         float64 `json:"unitPrice"`
	Notes             string  `json:"notes"`
	Status            string  `json:"status"`
	IsLowStock        bool    `json:"isLowStock"`
	CreatedAt         string  `json:"createdAt"`
	UpdatedAt         string  `json:"updatedAt"`
}

type movementRequest struct {
	MovementType  string `json:"movementType"`
	QuantityDelta int32  `json:"quantityDelta"`
	Reason        string `json:"reason"`
}

type movementResponse struct {
	ID            int64  `json:"id"`
	ItemID        int64  `json:"itemId"`
	MovementType  string `json:"movementType"`
	QuantityDelta int32  `json:"quantityDelta"`
	Reason        string `json:"reason"`
	UserID        *int64 `json:"userId,omitempty"`
	UserName      string `json:"userName,omitempty"`
	CreatedAt     string `json:"createdAt"`
}

// ComputeStatus calculates EXPIRED, LOW_STOCK, EXPIRING_SOON (<= 30 days), or OK.
func ComputeStatus(quantity, threshold int32, expiry pgtype.Date, now time.Time) string {
	if expiry.Valid {
		today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
		exp := time.Date(expiry.Time.Year(), expiry.Time.Month(), expiry.Time.Day(), 0, 0, 0, 0, time.UTC)
		if exp.Before(today) {
			return StatusExpired
		}
		if quantity <= threshold {
			return StatusLowStock
		}
		if !exp.After(today.AddDate(0, 0, 30)) {
			return StatusExpiringSoon
		}
		return StatusOK
	}
	if quantity <= threshold {
		return StatusLowStock
	}
	return StatusOK
}

// ApplyStockMovement validates and computes the new stock quantity and signed delta.
func ApplyStockMovement(currentQty int32, movementType string, delta int32) (int32, int32, error) {
	switch movementType {
	case "IN":
		if delta <= 0 {
			return 0, 0, errors.New("quantityDelta must be positive for IN movement")
		}
		return currentQty + delta, delta, nil
	case "OUT":
		if delta <= 0 {
			return 0, 0, errors.New("quantityDelta must be positive for OUT movement")
		}
		if currentQty-delta < 0 {
			return 0, 0, errors.New("insufficient stock for OUT movement")
		}
		return currentQty - delta, -delta, nil
	case "ADJUST":
		if delta == 0 {
			return 0, 0, errors.New("quantityDelta must be non-zero for ADJUST movement")
		}
		if currentQty+delta < 0 {
			return 0, 0, errors.New("stock quantity cannot become negative")
		}
		return currentQty + delta, delta, nil
	default:
		return 0, 0, errors.New("invalid movementType (must be IN, OUT, or ADJUST)")
	}
}

func validateItemRequest(req *itemRequest) string {
	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		return "name is required"
	}
	if req.Category == "" {
		req.Category = "MEDICATION"
	}
	switch req.Category {
	case "VACCINE", "MEDICATION", "SUPPLY", "FOOD":
	default:
		return "invalid category"
	}
	if req.Unit == "" {
		req.Unit = "τεμ."
	}
	if req.Quantity < 0 {
		return "quantity cannot be negative"
	}
	if req.UnitPrice < 0 {
		return "unitPrice cannot be negative"
	}
	if req.ExpiryDate != "" && !helpers.PgDate(req.ExpiryDate).Valid {
		return "invalid expiryDate (expected YYYY-MM-DD)"
	}
	return ""
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	categoryFilter := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("category")))
	lowStockOnly := strings.EqualFold(r.URL.Query().Get("lowStock"), "true")

	items, err := h.getQueries(r).ListInventoryItems(r.Context())
	if err != nil {
		log.Printf("ERROR: list inventory items: %v", err)
		middleware.RespondError(w, err)
		return
	}

	now := time.Now()
	result := make([]itemResponse, 0, len(items))
	for _, item := range items {
		if categoryFilter != "" && item.Category != categoryFilter {
			continue
		}
		isLow := item.Quantity <= item.MinStockThreshold
		if lowStockOnly && !isLow {
			continue
		}
		result = append(result, mapItem(item, now))
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var req itemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}
	if msg := validateItemRequest(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	threshold := int32(5)
	if req.MinStockThreshold != nil && *req.MinStockThreshold >= 0 {
		threshold = *req.MinStockThreshold
	}

	item, err := h.getQueries(r).CreateInventoryItem(r.Context(), db.CreateInventoryItemParams{
		Name:              req.Name,
		Category:          req.Category,
		Sku:               helpers.PgText(req.Sku),
		Unit:              req.Unit,
		Quantity:          req.Quantity,
		MinStockThreshold: threshold,
		LotNumber:         helpers.PgText(req.LotNumber),
		ExpiryDate:        helpers.PgDate(req.ExpiryDate),
		UnitPrice:         req.UnitPrice,
		Notes:             helpers.PgText(req.Notes),
	})
	if err != nil {
		log.Printf("ERROR: create inventory item: %v", err)
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusCreated, mapItem(item, time.Now()))
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid item ID",
		})
		return
	}

	var req itemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}
	if msg := validateItemRequest(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	threshold := int32(5)
	if req.MinStockThreshold != nil && *req.MinStockThreshold >= 0 {
		threshold = *req.MinStockThreshold
	}

	item, err := h.getQueries(r).UpdateInventoryItem(r.Context(), db.UpdateInventoryItemParams{
		ID:                id,
		Name:              req.Name,
		Category:          req.Category,
		Sku:               helpers.PgText(req.Sku),
		Unit:              req.Unit,
		MinStockThreshold: threshold,
		LotNumber:         helpers.PgText(req.LotNumber),
		ExpiryDate:        helpers.PgDate(req.ExpiryDate),
		UnitPrice:         req.UnitPrice,
		Notes:             helpers.PgText(req.Notes),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "inventory item not found",
			})
			return
		}
		log.Printf("ERROR: update inventory item %d: %v", id, err)
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusOK, mapItem(item, time.Now()))
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid item ID",
		})
		return
	}

	if err := h.getQueries(r).DeleteInventoryItem(r.Context(), id); err != nil {
		log.Printf("ERROR: delete inventory item %d: %v", id, err)
		middleware.RespondError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) AddMovement(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid item ID",
		})
		return
	}

	var req movementRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}
	req.MovementType = strings.ToUpper(strings.TrimSpace(req.MovementType))

	pool := h.getPool(r)
	tx, err := pool.Begin(r.Context())
	if err != nil {
		middleware.RespondError(w, err)
		return
	}
	defer tx.Rollback(r.Context())

	q := db.New(tx)
	item, err := q.GetInventoryItemByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "inventory item not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	newQty, signedDelta, err := ApplyStockMovement(item.Quantity, req.MovementType, req.QuantityDelta)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: err.Error(),
		})
		return
	}

	updatedItem, err := q.UpdateInventoryItemQuantity(r.Context(), id, newQty)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	var userID pgtype.Int8
	if u := auth.UserFromContext(r.Context()); u != nil && u.UserID > 0 {
		userID = pgtype.Int8{Int64: u.UserID, Valid: true}
	}

	mv, err := q.CreateStockMovement(r.Context(), db.CreateStockMovementParams{
		ItemID:        id,
		MovementType:  req.MovementType,
		QuantityDelta: signedDelta,
		Reason:        helpers.PgText(req.Reason),
		UserID:        userID,
	})
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	if err := tx.Commit(r.Context()); err != nil {
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusCreated, map[string]interface{}{
		"item": mapItem(updatedItem, time.Now()),
		"movement": movementResponse{
			ID:            mv.ID,
			ItemID:        mv.ItemID,
			MovementType:  mv.MovementType,
			QuantityDelta: mv.QuantityDelta,
			Reason:        helpers.TextVal(mv.Reason),
			UserID:        helpers.Int8Ptr(mv.UserID),
			CreatedAt:     helpers.TimeVal(mv.CreatedAt),
		},
	})
}

func (h *Handler) ListMovements(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid item ID",
		})
		return
	}

	rows, err := h.getQueries(r).ListStockMovementsByItem(r.Context(), id)
	if err != nil {
		log.Printf("ERROR: list stock movements for item %d: %v", id, err)
		middleware.RespondError(w, err)
		return
	}

	result := make([]movementResponse, len(rows))
	for i, row := range rows {
		result[i] = movementResponse{
			ID:            row.ID,
			ItemID:        row.ItemID,
			MovementType:  row.MovementType,
			QuantityDelta: row.QuantityDelta,
			Reason:        helpers.TextVal(row.Reason),
			UserID:        helpers.Int8Ptr(row.UserID),
			UserName:      row.UserName,
			CreatedAt:     helpers.TimeVal(row.CreatedAt),
		}
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

func mapItem(i *db.InventoryItem, now time.Time) itemResponse {
	return itemResponse{
		ID:                i.ID,
		Name:              i.Name,
		Category:          i.Category,
		Sku:               helpers.TextVal(i.Sku),
		Unit:              i.Unit,
		Quantity:          i.Quantity,
		MinStockThreshold: i.MinStockThreshold,
		LotNumber:         helpers.TextVal(i.LotNumber),
		ExpiryDate:        helpers.DateVal(i.ExpiryDate),
		UnitPrice:         i.UnitPrice,
		Notes:             helpers.TextVal(i.Notes),
		Status:            ComputeStatus(i.Quantity, i.MinStockThreshold, i.ExpiryDate, now),
		IsLowStock:        i.Quantity <= i.MinStockThreshold,
		CreatedAt:         helpers.TimeVal(i.CreatedAt),
		UpdatedAt:         helpers.TimeVal(i.UpdatedAt),
	}
}
