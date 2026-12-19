package vaccination

import (
	"encoding/json"
	"errors"
	"fmt"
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
	"github.com/iosifidis/vetcloud/internal/mailer"
	"github.com/iosifidis/vetcloud/internal/middleware"
	"github.com/iosifidis/vetcloud/internal/settings"
)

const (
	StatusOverdue = "OVERDUE"
	StatusDueSoon = "DUE_SOON"
	StatusActive  = "ACTIVE"
)

type Handler struct {
	defaultQueries *db.Queries
	settingsSvc    *settings.Service
}

func (h *Handler) getQueries(r *http.Request) *db.Queries {
	pool := middleware.TenantPoolFromContext(r.Context())
	if pool != nil {
		return db.New(pool)
	}
	return h.defaultQueries
}

func RegisterRoutes(r chi.Router, pool *pgxpool.Pool, authSvc *auth.Service, settingsSvc *settings.Service) {
	h := &Handler{
		defaultQueries: db.New(pool),
		settingsSvc:    settingsSvc,
	}

	r.Route("/api/vaccinations", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))

		r.Get("/", h.List)
		r.Post("/", h.Create)
		r.Get("/patient/{patientId}", h.ListByPatient)
		r.Put("/{id}", h.Update)
		r.Delete("/{id}", h.Delete)
		r.Post("/{id}/send-reminder", h.SendReminder)
	})
}

type vaccinationRequest struct {
	PatientID      int64  `json:"patientId"`
	VetID          *int64 `json:"vetId"`
	ProductName    string `json:"productName"`
	Category       string `json:"category"`
	LotNumber      string `json:"lotNumber"`
	DoseRoute      string `json:"doseRoute"`
	AdministeredAt string `json:"administeredAt"`
	NextDueAt      string `json:"nextDueAt"`
	Notes          string `json:"notes"`
}

type vaccinationResponse struct {
	ID             int64  `json:"id"`
	PatientID      int64  `json:"patientId"`
	VetID          *int64 `json:"vetId,omitempty"`
	ProductName    string `json:"productName"`
	Category       string `json:"category"`
	LotNumber      string `json:"lotNumber"`
	DoseRoute      string `json:"doseRoute"`
	AdministeredAt string `json:"administeredAt"`
	NextDueAt      string `json:"nextDueAt"`
	Notes          string `json:"notes"`
	Status         string `json:"status"`
	PatientName    string `json:"patientName,omitempty"`
	Species        string `json:"species,omitempty"`
	OwnerName      string `json:"ownerName,omitempty"`
	OwnerPhone     string `json:"ownerPhone,omitempty"`
	OwnerEmail     string `json:"ownerEmail,omitempty"`
	VetName        string `json:"vetName,omitempty"`
	CreatedAt      string `json:"createdAt"`
	UpdatedAt      string `json:"updatedAt"`
}

// ComputeStatus returns OVERDUE, DUE_SOON (<= 30 days), or ACTIVE.
func ComputeStatus(nextDue pgtype.Date, now time.Time) string {
	if !nextDue.Valid {
		return StatusActive
	}
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	due := time.Date(nextDue.Time.Year(), nextDue.Time.Month(), nextDue.Time.Day(), 0, 0, 0, 0, time.UTC)

	if due.Before(today) {
		return StatusOverdue
	}
	if !due.After(today.AddDate(0, 0, 30)) {
		return StatusDueSoon
	}
	return StatusActive
}

func validateVaccinationRequest(req *vaccinationRequest) string {
	if req.PatientID <= 0 {
		return "patientId is required"
	}
	req.ProductName = strings.TrimSpace(req.ProductName)
	if req.ProductName == "" {
		return "productName is required"
	}
	if req.Category == "" {
		req.Category = "VACCINE"
	}
	switch req.Category {
	case "VACCINE", "DEWORMING", "ECTOPARASITE":
	default:
		return "invalid category (must be VACCINE, DEWORMING, or ECTOPARASITE)"
	}
	if req.AdministeredAt == "" || !helpers.PgDate(req.AdministeredAt).Valid {
		return "valid administeredAt date (YYYY-MM-DD) is required"
	}
	if req.NextDueAt != "" && !helpers.PgDate(req.NextDueAt).Valid {
		return "invalid nextDueAt date (expected YYYY-MM-DD)"
	}
	return ""
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	statusFilter := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("status")))
	categoryFilter := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("category")))

	rows, err := h.getQueries(r).ListVaccinations(r.Context())
	if err != nil {
		log.Printf("ERROR: list vaccinations: %v", err)
		middleware.RespondError(w, err)
		return
	}

	now := time.Now()
	result := make([]vaccinationResponse, 0, len(rows))
	for _, row := range rows {
		status := ComputeStatus(row.NextDueAt, now)
		if statusFilter != "" && status != statusFilter {
			continue
		}
		if categoryFilter != "" && row.Category != categoryFilter {
			continue
		}
		result = append(result, vaccinationResponse{
			ID:             row.ID,
			PatientID:      row.PatientID,
			VetID:          helpers.Int8Ptr(row.VetID),
			ProductName:    row.ProductName,
			Category:       row.Category,
			LotNumber:      helpers.TextVal(row.LotNumber),
			DoseRoute:      helpers.TextVal(row.DoseRoute),
			AdministeredAt: helpers.DateVal(row.AdministeredAt),
			NextDueAt:      helpers.DateVal(row.NextDueAt),
			Notes:          helpers.TextVal(row.Notes),
			Status:         status,
			PatientName:    row.PatientName,
			Species:        row.Species,
			OwnerName:      row.OwnerName,
			OwnerPhone:     helpers.TextVal(row.OwnerPhone),
			OwnerEmail:     row.OwnerEmail,
			VetName:        row.VetName,
			CreatedAt:      helpers.TimeVal(row.CreatedAt),
			UpdatedAt:      helpers.TimeVal(row.UpdatedAt),
		})
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

func (h *Handler) ListByPatient(w http.ResponseWriter, r *http.Request) {
	patientID, err := strconv.ParseInt(chi.URLParam(r, "patientId"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid patient ID",
		})
		return
	}

	rows, err := h.getQueries(r).ListVaccinationsByPatient(r.Context(), patientID)
	if err != nil {
		log.Printf("ERROR: list vaccinations for patient %d: %v", patientID, err)
		middleware.RespondError(w, err)
		return
	}

	now := time.Now()
	result := make([]vaccinationResponse, len(rows))
	for i, row := range rows {
		result[i] = vaccinationResponse{
			ID:             row.ID,
			PatientID:      row.PatientID,
			VetID:          helpers.Int8Ptr(row.VetID),
			ProductName:    row.ProductName,
			Category:       row.Category,
			LotNumber:      helpers.TextVal(row.LotNumber),
			DoseRoute:      helpers.TextVal(row.DoseRoute),
			AdministeredAt: helpers.DateVal(row.AdministeredAt),
			NextDueAt:      helpers.DateVal(row.NextDueAt),
			Notes:          helpers.TextVal(row.Notes),
			Status:         ComputeStatus(row.NextDueAt, now),
			VetName:        row.VetName,
			CreatedAt:      helpers.TimeVal(row.CreatedAt),
			UpdatedAt:      helpers.TimeVal(row.UpdatedAt),
		}
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var req vaccinationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if msg := validateVaccinationRequest(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	vetID := resolveVetID(r, req.VetID)
	v, err := h.getQueries(r).CreateVaccination(r.Context(), db.CreateVaccinationParams{
		PatientID:      req.PatientID,
		VetID:          vetID,
		ProductName:    req.ProductName,
		Category:       req.Category,
		LotNumber:      helpers.PgText(req.LotNumber),
		DoseRoute:      helpers.PgText(req.DoseRoute),
		AdministeredAt: helpers.PgDate(req.AdministeredAt),
		NextDueAt:      helpers.PgDate(req.NextDueAt),
		Notes:          helpers.PgText(req.Notes),
	})
	if err != nil {
		log.Printf("ERROR: create vaccination: %v", err)
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusCreated, mapVaccination(v))
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid vaccination ID",
		})
		return
	}

	var req vaccinationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if msg := validateVaccinationRequest(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	vetID := resolveVetID(r, req.VetID)
	v, err := h.getQueries(r).UpdateVaccination(r.Context(), db.UpdateVaccinationParams{
		ID:             id,
		PatientID:      req.PatientID,
		VetID:          vetID,
		ProductName:    req.ProductName,
		Category:       req.Category,
		LotNumber:      helpers.PgText(req.LotNumber),
		DoseRoute:      helpers.PgText(req.DoseRoute),
		AdministeredAt: helpers.PgDate(req.AdministeredAt),
		NextDueAt:      helpers.PgDate(req.NextDueAt),
		Notes:          helpers.PgText(req.Notes),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "vaccination not found",
			})
			return
		}
		log.Printf("ERROR: update vaccination %d: %v", id, err)
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusOK, mapVaccination(v))
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid vaccination ID",
		})
		return
	}

	if err := h.getQueries(r).DeleteVaccination(r.Context(), id); err != nil {
		log.Printf("ERROR: delete vaccination %d: %v", id, err)
		middleware.RespondError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) SendReminder(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid vaccination ID",
		})
		return
	}

	if h.settingsSvc == nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "SMTP service is not configured",
		})
		return
	}

	cfg, err := h.settingsSvc.GetSMTPConfig(r.Context())
	if err != nil {
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error", Message: "failed to load SMTP settings",
		})
		return
	}
	if !cfg.Enabled {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "Το SMTP δεν είναι ενεργοποιημένο στις ρυθμίσεις.",
		})
		return
	}

	row, err := h.getQueries(r).GetVaccinationWithOwner(r.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "vaccination not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	if strings.TrimSpace(row.OwnerEmail) == "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "Ο ιδιοκτήτης δεν διαθέτει καταχωρημένο email.",
		})
		return
	}

	dueStr := helpers.DateVal(row.NextDueAt)
	if dueStr == "" {
		dueStr = "προσεχώς"
	}
	subject := fmt.Sprintf("Υπενθύμιση Εμβολιασμού (%s) — VetCloud", row.PatientName)
	body := fmt.Sprintf(
		"Αγαπητέ/ή %s,\n\nΣας υπενθυμίζουμε ότι για το κατοικίδιό σας (%s) εκκρεμεί η επόμενη δόση: %s (Ημ. λήξης: %s).\n\nΠαρακαλούμε επικοινωνήστε με την κλινική μας για ραντεβού.\n",
		row.OwnerName, row.PatientName, row.ProductName, dueStr,
	)

	if err := mailer.Send(r.Context(), *cfg, row.OwnerEmail, subject, body); err != nil {
		middleware.RespondJSON(w, http.StatusBadGateway, middleware.ErrorResponse{
			Error: "SMTP Error", Message: err.Error(),
		})
		return
	}

	middleware.RespondJSON(w, http.StatusOK, map[string]string{
		"message": "Η υπενθύμιση email στάλθηκε επιτυχώς.",
	})
}

func resolveVetID(r *http.Request, explicit *int64) pgtype.Int8 {
	if explicit != nil && *explicit > 0 {
		return pgtype.Int8{Int64: *explicit, Valid: true}
	}
	if u := auth.UserFromContext(r.Context()); u != nil && u.UserID > 0 {
		return pgtype.Int8{Int64: u.UserID, Valid: true}
	}
	return pgtype.Int8{Valid: false}
}

func mapVaccination(v *db.Vaccination) vaccinationResponse {
	return vaccinationResponse{
		ID:             v.ID,
		PatientID:      v.PatientID,
		VetID:          helpers.Int8Ptr(v.VetID),
		ProductName:    v.ProductName,
		Category:       v.Category,
		LotNumber:      helpers.TextVal(v.LotNumber),
		DoseRoute:      helpers.TextVal(v.DoseRoute),
		AdministeredAt: helpers.DateVal(v.AdministeredAt),
		NextDueAt:      helpers.DateVal(v.NextDueAt),
		Notes:          helpers.TextVal(v.Notes),
		Status:         ComputeStatus(v.NextDueAt, time.Now()),
		CreatedAt:      helpers.TimeVal(v.CreatedAt),
		UpdatedAt:      helpers.TimeVal(v.UpdatedAt),
	}
}
