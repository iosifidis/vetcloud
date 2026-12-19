package notification

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgtype"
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

	r.Route("/api/notifications", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))

		r.Get("/", h.List)
		r.Put("/read-all", h.MarkAllRead)
		r.Put("/{id}/read", h.MarkRead)
		r.Post("/push/subscribe", h.SubscribePush)
		r.Delete("/push/unsubscribe", h.UnsubscribePush)
	})
}

type notificationResponse struct {
	ID        int64  `json:"id"`
	UserID    *int64 `json:"userId,omitempty"`
	Type      string `json:"type"`
	Title     string `json:"title"`
	Body      string `json:"body"`
	LinkURL   string `json:"linkUrl,omitempty"`
	IsRead    bool   `json:"isRead"`
	CreatedAt string `json:"createdAt"`
}

type pushSubscribeRequest struct {
	Endpoint  string `json:"endpoint"`
	P256dhKey string `json:"p256dhKey"`
	AuthKey   string `json:"authKey"`
}

type pushUnsubscribeRequest struct {
	Endpoint string `json:"endpoint"`
}

func CountUnread(items []*db.Notification) int {
	count := 0
	for _, n := range items {
		if !n.IsRead {
			count++
		}
	}
	return count
}

func validatePushSubscription(req *pushSubscribeRequest) string {
	req.Endpoint = strings.TrimSpace(req.Endpoint)
	req.P256dhKey = strings.TrimSpace(req.P256dhKey)
	req.AuthKey = strings.TrimSpace(req.AuthKey)

	if req.Endpoint == "" || (!strings.HasPrefix(req.Endpoint, "https://") && !strings.HasPrefix(req.Endpoint, "http://")) {
		return "valid push subscription endpoint URL is required"
	}
	if req.P256dhKey == "" || req.AuthKey == "" {
		return "p256dhKey and authKey are required"
	}
	return ""
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	u := auth.UserFromContext(r.Context())
	if u == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{Error: "Unauthorized"})
		return
	}

	rows, err := h.getQueries(r).ListNotificationsForUser(r.Context(), pgtype.Int8{Int64: u.UserID, Valid: true})
	if err != nil {
		log.Printf("ERROR: list notifications: %v", err)
		middleware.RespondError(w, err)
		return
	}

	items := make([]notificationResponse, len(rows))
	for i, row := range rows {
		items[i] = notificationResponse{
			ID:        row.ID,
			UserID:    helpers.Int8Ptr(row.UserID),
			Type:      row.Type,
			Title:     row.Title,
			Body:      row.Body,
			LinkURL:   helpers.TextVal(row.LinkUrl),
			IsRead:    row.IsRead,
			CreatedAt: helpers.TimeVal(row.CreatedAt),
		}
	}

	middleware.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"notifications": items,
		"unreadCount":   CountUnread(rows),
	})
}

func (h *Handler) MarkRead(w http.ResponseWriter, r *http.Request) {
	u := auth.UserFromContext(r.Context())
	if u == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{Error: "Unauthorized"})
		return
	}

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid notification ID",
		})
		return
	}

	if err := h.getQueries(r).MarkNotificationRead(r.Context(), id, pgtype.Int8{Int64: u.UserID, Valid: true}); err != nil {
		middleware.RespondError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) MarkAllRead(w http.ResponseWriter, r *http.Request) {
	u := auth.UserFromContext(r.Context())
	if u == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{Error: "Unauthorized"})
		return
	}

	if err := h.getQueries(r).MarkAllNotificationsRead(r.Context(), pgtype.Int8{Int64: u.UserID, Valid: true}); err != nil {
		middleware.RespondError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) SubscribePush(w http.ResponseWriter, r *http.Request) {
	u := auth.UserFromContext(r.Context())
	if u == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{Error: "Unauthorized"})
		return
	}

	var req pushSubscribeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}
	if msg := validatePushSubscription(&req); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	sub, err := h.getQueries(r).UpsertPushSubscription(r.Context(), db.UpsertPushSubscriptionParams{
		UserID:    u.UserID,
		Endpoint:  req.Endpoint,
		P256dhKey: req.P256dhKey,
		AuthKey:   req.AuthKey,
	})
	if err != nil {
		log.Printf("ERROR: subscribe push: %v", err)
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusCreated, sub)
}

func (h *Handler) UnsubscribePush(w http.ResponseWriter, r *http.Request) {
	u := auth.UserFromContext(r.Context())
	if u == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{Error: "Unauthorized"})
		return
	}

	var req pushUnsubscribeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Endpoint) == "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "endpoint is required",
		})
		return
	}

	if err := h.getQueries(r).DeletePushSubscription(r.Context(), u.UserID, strings.TrimSpace(req.Endpoint)); err != nil {
		middleware.RespondError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
