package user

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iosifidis/vetcloud/internal/auth"
	"github.com/iosifidis/vetcloud/internal/config"
	"github.com/iosifidis/vetcloud/internal/db"
	"github.com/iosifidis/vetcloud/internal/helpers"
	"github.com/iosifidis/vetcloud/internal/middleware"
)

// Handler handles user HTTP requests.
type Handler struct {
	defaultQueries *db.Queries
	authSvc        *auth.Service
}

// getQueries returns the database queries for the current tenant.
func (h *Handler) getQueries(r *http.Request) *db.Queries {
	pool := middleware.TenantPoolFromContext(r.Context())
	if pool != nil {
		return db.New(pool)
	}
	return h.defaultQueries
}

// RegisterRoutes mounts user routes.
func RegisterRoutes(r chi.Router, cfg *config.Config, pool *pgxpool.Pool, authSvc *auth.Service) {
	h := &Handler{
		defaultQueries: db.New(pool),
		authSvc:        authSvc,
	}

	r.Route("/api/users", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))

		// Any authenticated user can list vets (needed for appointment form)
		r.Get("/vets", h.ListVets)
		// Current user password change
		r.Post("/me/password", h.ChangePassword)
		// Profile access — owner or ADMIN
		r.Get("/{id}", h.GetByID)
		r.Put("/{id}", h.Update)

		// ADMIN-only routes
		r.With(auth.RequireRole("ADMIN")).Get("/", h.List)
		r.With(auth.RequireRole("ADMIN")).Post("/", h.Create)
		r.With(auth.RequireRole("ADMIN")).Delete("/{id}", h.Delete)
	})
}

// --- Response types ---

type userResponse struct {
	ID        int64  `json:"id"`
	Username  string `json:"username"`
	Email     string `json:"email"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	IsActive  bool   `json:"isActive"`
	RoleName  string `json:"roleName"`
	Specialty string `json:"specialty,omitempty"`
	AvatarURL string `json:"avatarUrl,omitempty"`
}

type userDetailResponse struct {
	userResponse
	RolePermissions []string `json:"rolePermissions"`
}

type userCreateRequest struct {
	Username  string `json:"username"`
	Password  string `json:"password"`
	Email     string `json:"email"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	RoleName  string `json:"roleName"`
}

type userUpdateRequest struct {
	Email     *string `json:"email"`
	FirstName *string `json:"firstName"`
	LastName  *string `json:"lastName"`
	IsActive  *bool   `json:"isActive"`
	Specialty *string `json:"specialty"`
	AvatarURL *string `json:"avatarUrl"`
}

type changePasswordRequest struct {
	CurrentPassword string `json:"currentPassword"`
	NewPassword     string `json:"newPassword"`
}

// --- Handlers ---

// List returns all users.
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	users, err := h.getQueries(r).ListUsers(r.Context())
	if err != nil {
		log.Printf("ERROR: list users: %v", err)
		middleware.RespondError(w, err)
		return
	}

	result := make([]userResponse, len(users))
	for i, u := range users {
		result[i] = userResponse{
			ID:        u.ID,
			Username:  u.Username,
			Email:     helpers.TextVal(u.Email),
			FirstName: helpers.TextVal(u.FirstName),
			LastName:  helpers.TextVal(u.LastName),
			IsActive:  u.IsActive,
			RoleName:  u.RoleName,
		}
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

// ListVets returns all active veterinarians.
func (h *Handler) ListVets(w http.ResponseWriter, r *http.Request) {
	vets, err := h.getQueries(r).ListVets(r.Context())
	if err != nil {
		log.Printf("ERROR: list vets: %v", err)
		middleware.RespondError(w, err)
		return
	}

	result := make([]userResponse, len(vets))
	for i, u := range vets {
		result[i] = userResponse{
			ID:        u.ID,
			Username:  u.Username,
			Email:     helpers.TextVal(u.Email),
			FirstName: helpers.TextVal(u.FirstName),
			LastName:  helpers.TextVal(u.LastName),
			IsActive:  u.IsActive,
			RoleName:  u.RoleName,
		}
	}
	middleware.RespondJSON(w, http.StatusOK, result)
}

// GetByID returns a user by ID. Only the user themselves or an ADMIN may access.
func (h *Handler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r, "id")
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid user ID",
		})
		return
	}

	caller := auth.UserFromContext(r.Context())
	if caller == nil || (caller.Role != "ADMIN" && caller.UserID != id) {
		middleware.RespondJSON(w, http.StatusForbidden, middleware.ErrorResponse{
			Error: "Forbidden", Message: "insufficient permissions",
		})
		return
	}

	u, err := h.getQueries(r).GetUserByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "user not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	res := userDetailResponse{
		userResponse: userResponse{
			ID:        u.ID,
			Username:  u.Username,
			Email:     helpers.TextVal(u.Email),
			FirstName: helpers.TextVal(u.FirstName),
			LastName:  helpers.TextVal(u.LastName),
			IsActive:  u.IsActive,
			RoleName:  u.RoleName,
		},
		RolePermissions: u.RolePermissions,
	}
	if fields, err := h.getQueries(r).GetUserProfileFields(r.Context(), id); err == nil {
		res.Specialty = helpers.TextVal(fields.Specialty)
		res.AvatarURL = helpers.TextVal(fields.AvatarUrl)
	}
	middleware.RespondJSON(w, http.StatusOK, res)
}

// Create creates a new user.
func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var req userCreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if req.Username == "" || req.Password == "" || req.RoleName == "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "username, password, and roleName are required",
		})
		return
	}

	// 1. Get role by name
	role, err := h.getQueries(r).GetRoleByName(r.Context(), req.RoleName)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "invalid role name",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	// 2. Hash password
	hashed, err := h.authSvc.HashPassword(req.Password)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	// 3. Insert user
	u, err := h.getQueries(r).CreateUser(r.Context(), db.CreateUserParams{
		Username:     req.Username,
		PasswordHash: hashed,
		Email:        helpers.PgText(req.Email),
		FirstName:    helpers.PgText(req.FirstName),
		LastName:     helpers.PgText(req.LastName),
		RoleID:       pgtype.Int8{Int64: role.ID, Valid: true},
	})
	if err != nil {
		log.Printf("ERROR: create user: %v", err)
		middleware.RespondError(w, err)
		return
	}

	res := userResponse{
		ID:        u.ID,
		Username:  u.Username,
		Email:     helpers.TextVal(u.Email),
		FirstName: helpers.TextVal(u.FirstName),
		LastName:  helpers.TextVal(u.LastName),
		IsActive:  u.IsActive,
		RoleName:  role.Name,
	}
	middleware.RespondJSON(w, http.StatusCreated, res)
}

// Update updates an existing user. Only the user themselves or an ADMIN may update.
// Only ADMINs may change the isActive field (deactivation).
func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r, "id")
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid user ID",
		})
		return
	}

	caller := auth.UserFromContext(r.Context())
	if caller == nil || (caller.Role != "ADMIN" && caller.UserID != id) {
		middleware.RespondJSON(w, http.StatusForbidden, middleware.ErrorResponse{
			Error: "Forbidden", Message: "insufficient permissions",
		})
		return
	}

	var req userUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	// Only admins may toggle isActive (deactivation); silently ignore for non-admins
	if req.IsActive != nil && (caller == nil || caller.Role != "ADMIN") {
		req.IsActive = nil
	}

	var emailVal pgtype.Text
	if req.Email != nil {
		emailVal = helpers.PgText(*req.Email)
	}
	var firstVal pgtype.Text
	if req.FirstName != nil {
		firstVal = helpers.PgText(*req.FirstName)
	}
	var lastVal pgtype.Text
	if req.LastName != nil {
		lastVal = helpers.PgText(*req.LastName)
	}
	var activeVal pgtype.Bool
	if req.IsActive != nil {
		activeVal = helpers.PgBoolVal(*req.IsActive)
	}

	u, err := h.getQueries(r).UpdateUser(r.Context(), db.UpdateUserParams{
		ID:        id,
		Email:     emailVal,
		FirstName: firstVal,
		LastName:  lastVal,
		IsActive:  activeVal,
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "user not found",
			})
			return
		}
		log.Printf("ERROR: update user: %v", err)
		middleware.RespondError(w, err)
		return
	}

	if req.Specialty != nil || req.AvatarURL != nil {
		var specVal, avatarVal pgtype.Text
		if req.Specialty != nil {
			specVal = helpers.PgText(*req.Specialty)
		}
		if req.AvatarURL != nil {
			avatarVal = helpers.PgText(*req.AvatarURL)
		}
		_ = h.getQueries(r).UpdateUserProfileFields(r.Context(), id, specVal, avatarVal)
	}

	resp := userResponse{
		ID:        u.ID,
		Username:  u.Username,
		Email:     helpers.TextVal(u.Email),
		FirstName: helpers.TextVal(u.FirstName),
		LastName:  helpers.TextVal(u.LastName),
		IsActive:  u.IsActive,
	}
	if fields, err := h.getQueries(r).GetUserProfileFields(r.Context(), id); err == nil {
		resp.Specialty = helpers.TextVal(fields.Specialty)
		resp.AvatarURL = helpers.TextVal(fields.AvatarUrl)
	}
	middleware.RespondJSON(w, http.StatusOK, resp)
}

// Delete deletes a user.
func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := parseID(r, "id")
	if err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid user ID",
		})
		return
	}

	err = h.getQueries(r).DeleteUser(r.Context(), id)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// ChangePassword updates the authenticated user's password after verifying currentPassword.
func (h *Handler) ChangePassword(w http.ResponseWriter, r *http.Request) {
	caller := auth.UserFromContext(r.Context())
	if caller == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
			Error: "Unauthorized",
		})
		return
	}

	var req changePasswordRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if msg := validatePasswordChange(req.CurrentPassword, req.NewPassword); msg != "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: msg,
		})
		return
	}

	u, err := h.getQueries(r).GetUserByID(r.Context(), caller.UserID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusNotFound, middleware.ErrorResponse{
				Error: "Not Found", Message: "user not found",
			})
			return
		}
		middleware.RespondError(w, err)
		return
	}

	if err := h.authSvc.CheckPassword(u.PasswordHash, req.CurrentPassword); err != nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
			Error: "Unauthorized", Message: "current password is incorrect",
		})
		return
	}

	newHash, err := h.authSvc.HashPassword(req.NewPassword)
	if err != nil {
		middleware.RespondError(w, err)
		return
	}

	if err := h.getQueries(r).UpdateUserPassword(r.Context(), caller.UserID, newHash); err != nil {
		log.Printf("ERROR: update user password: %v", err)
		middleware.RespondError(w, err)
		return
	}

	middleware.RespondJSON(w, http.StatusOK, map[string]string{
		"message": "password updated successfully",
	})
}

func validatePasswordChange(currentPassword, newPassword string) string {
	if currentPassword == "" || newPassword == "" {
		return "currentPassword and newPassword are required"
	}
	if len(newPassword) < 8 {
		return "newPassword must be at least 8 characters"
	}
	if currentPassword == newPassword {
		return "newPassword must be different from currentPassword"
	}
	return ""
}

// --- Helpers ---

func parseID(r *http.Request, param string) (int64, error) {
	return strconv.ParseInt(chi.URLParam(r, param), 10, 64)
}
