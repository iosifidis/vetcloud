package search

import (
	"log"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iosifidis/vetcloud/internal/auth"
	"github.com/iosifidis/vetcloud/internal/db"
	"github.com/iosifidis/vetcloud/internal/helpers"
	"github.com/iosifidis/vetcloud/internal/middleware"
)

type Handler struct {
	defaultQueries *db.Queries
}

func (h *Handler) getQueries(r *http.Request) *db.Queries {
	pool := middleware.TenantPoolFromContext(r.Context())
	if pool != nil {
		return db.New(pool)
	}
	return h.defaultQueries
}

func RegisterRoutes(r chi.Router, pool *pgxpool.Pool, authSvc *auth.Service) {
	h := &Handler{defaultQueries: db.New(pool)}

	r.With(auth.Middleware(authSvc)).Get("/api/search", h.GlobalSearch)
}

type clientSearchItem struct {
	ID               int64  `json:"id"`
	FirstName        string `json:"firstName"`
	LastName         string `json:"lastName"`
	Phone            string `json:"phone"`
	Email            string `json:"email"`
	Afm              string `json:"afm"`
	IsStrayCaretaker bool   `json:"isStrayCaretaker"`
}

type patientSearchItem struct {
	ID              int64  `json:"id"`
	Name            string `json:"name"`
	Species         string `json:"species"`
	Breed           string `json:"breed"`
	MicrochipNumber string `json:"microchipNumber"`
	PassportNumber  string `json:"passportNumber"`
	OwnerName       string `json:"ownerName"`
}

type searchResponse struct {
	Clients  []clientSearchItem  `json:"clients"`
	Patients []patientSearchItem `json:"patients"`
}

func (h *Handler) GlobalSearch(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" {
		middleware.RespondJSON(w, http.StatusOK, searchResponse{
			Clients:  []clientSearchItem{},
			Patients: []patientSearchItem{},
		})
		return
	}

	queries := h.getQueries(r)
	term := helpers.PgText(q)

	clients, err := queries.SearchGlobalClients(r.Context(), term)
	if err != nil {
		log.Printf("ERROR: global search clients: %v", err)
		middleware.RespondError(w, err)
		return
	}

	patients, err := queries.SearchGlobalPatients(r.Context(), term)
	if err != nil {
		log.Printf("ERROR: global search patients: %v", err)
		middleware.RespondError(w, err)
		return
	}

	clientItems := make([]clientSearchItem, len(clients))
	for i, c := range clients {
		clientItems[i] = clientSearchItem{
			ID:               c.ID,
			FirstName:        c.FirstName,
			LastName:         c.LastName,
			Phone:            helpers.TextVal(c.Phone),
			Email:            c.Email,
			Afm:              helpers.TextVal(c.Afm),
			IsStrayCaretaker: helpers.BoolVal(c.IsStrayCaretaker),
		}
	}

	patientItems := make([]patientSearchItem, len(patients))
	for i, p := range patients {
		patientItems[i] = patientSearchItem{
			ID:              p.ID,
			Name:            p.Name,
			Species:         p.Species,
			Breed:           helpers.TextVal(p.Breed),
			MicrochipNumber: helpers.TextVal(p.MicrochipNumber),
			PassportNumber:  helpers.TextVal(p.PassportNumber),
			OwnerName:       strings.TrimSpace(p.OwnerFirstName + " " + p.OwnerLastName),
		}
	}

	middleware.RespondJSON(w, http.StatusOK, searchResponse{
		Clients:  clientItems,
		Patients: patientItems,
	})
}
