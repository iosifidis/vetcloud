package adminexport

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iosifidis/vetcloud/internal/auth"
	"github.com/iosifidis/vetcloud/internal/db"
	"github.com/iosifidis/vetcloud/internal/middleware"
)

// ExportPayload represents the full non-secret clinic data backup.
type ExportPayload struct {
	ExportedAt     time.Time        `json:"exportedAt"`
	Clients        any              `json:"clients"`
	Patients       any              `json:"patients"`
	Appointments   any              `json:"appointments"`
	MedicalRecords []map[string]any `json:"medicalRecords"`
	PatientAlerts  []map[string]any `json:"patientAlerts"`
	Vaccinations   any              `json:"vaccinations"`
	InventoryItems any              `json:"inventoryItems"`
	Invoices       any              `json:"invoices"`
	InvoiceItems   []map[string]any `json:"invoiceItems"`
	Payments       []map[string]any `json:"payments"`
}

// RegisterRoutes mounts the ADMIN-only data export endpoint.
func RegisterRoutes(r chi.Router, pool *pgxpool.Pool, authSvc *auth.Service) {
	r.Route("/api/admin", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))
		r.Use(auth.RequireRole("ADMIN"))

		r.Get("/export", handleExport(pool))
	})
}

func handleExport(pool *pgxpool.Pool) http.HandlerFunc {
	q := db.New(pool)
	return func(w http.ResponseWriter, r *http.Request) {
		ctx := r.Context()

		clients, err := q.ListClients(ctx)
		if err != nil {
			respondExportError(w, "failed to export clients")
			return
		}
		patients, err := q.ListAllPatients(ctx)
		if err != nil {
			respondExportError(w, "failed to export patients")
			return
		}
		appointments, err := q.ListAppointments(ctx)
		if err != nil {
			respondExportError(w, "failed to export appointments")
			return
		}
		medicalRecords, err := queryRowsAsMaps(ctx, pool, "SELECT * FROM medical_records ORDER BY id")
		if err != nil {
			respondExportError(w, "failed to export medical records")
			return
		}
		patientAlerts, err := queryRowsAsMaps(ctx, pool, "SELECT * FROM patient_alerts ORDER BY id")
		if err != nil {
			respondExportError(w, "failed to export patient alerts")
			return
		}
		vaccinations, err := q.ListVaccinations(ctx)
		if err != nil {
			respondExportError(w, "failed to export vaccinations")
			return
		}
		inventoryItems, err := q.ListInventoryItems(ctx)
		if err != nil {
			respondExportError(w, "failed to export inventory items")
			return
		}
		invoices, err := q.ListInvoices(ctx)
		if err != nil {
			respondExportError(w, "failed to export invoices")
			return
		}
		invoiceItems, err := queryRowsAsMaps(ctx, pool, "SELECT * FROM invoice_items ORDER BY id")
		if err != nil {
			respondExportError(w, "failed to export invoice items")
			return
		}
		payments, err := queryRowsAsMaps(ctx, pool, "SELECT * FROM payments ORDER BY id")
		if err != nil {
			respondExportError(w, "failed to export payments")
			return
		}

		now := time.Now().UTC()
		payload := ExportPayload{
			ExportedAt:     now,
			Clients:        clients,
			Patients:       patients,
			Appointments:   appointments,
			MedicalRecords: medicalRecords,
			PatientAlerts:  patientAlerts,
			Vaccinations:   vaccinations,
			InventoryItems: inventoryItems,
			Invoices:       invoices,
			InvoiceItems:   invoiceItems,
			Payments:       payments,
		}

		filename := fmt.Sprintf("vetcloud-export-%s.json", now.Format("2006-01-02"))
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=%q", filename))
		w.WriteHeader(http.StatusOK)

		enc := json.NewEncoder(w)
		enc.SetIndent("", "  ")
		_ = enc.Encode(payload)
	}
}

func respondExportError(w http.ResponseWriter, msg string) {
	middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
		Error:   "Internal Server Error",
		Message: msg,
	})
}

func queryRowsAsMaps(ctx context.Context, pool *pgxpool.Pool, query string) ([]map[string]any, error) {
	rows, err := pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	fields := rows.FieldDescriptions()
	result := make([]map[string]any, 0)
	for rows.Next() {
		values, err := rows.Values()
		if err != nil {
			return nil, err
		}
		rowMap := make(map[string]any, len(fields))
		for i, fd := range fields {
			rowMap[string(fd.Name)] = values[i]
		}
		result = append(result, rowMap)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return result, nil
}
