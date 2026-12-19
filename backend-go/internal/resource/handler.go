package resource

import (
	"log"
	"net/http"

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

	r.With(auth.Middleware(authSvc)).Get("/api/resources", h.List)
}

type resourceResponse struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Type      string `json:"type"`
	ColorCode string `json:"colorCode"`
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	resources, err := h.getQueries(r).ListResources(r.Context())
	if err != nil {
		log.Printf("ERROR: list resources: %v", err)
		middleware.RespondError(w, err)
		return
	}

	result := make([]resourceResponse, len(resources))
	for i, res := range resources {
		result[i] = resourceResponse{
			ID:        res.ID,
			Name:      res.Name,
			Type:      res.Type,
			ColorCode: helpers.TextVal(res.ColorCode),
		}
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}
