package auth

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iosifidis/vetcloud/internal/config"
	"github.com/iosifidis/vetcloud/internal/db"
	"github.com/iosifidis/vetcloud/internal/middleware"
)

// Handler handles authentication HTTP requests.
type Handler struct {
	defaultQueries *db.Queries
	auth           *Service
	cfg            *config.Config
}

// getQueries returns the database queries for the current tenant.
func (h *Handler) getQueries(r *http.Request) *db.Queries {
	pool := middleware.TenantPoolFromContext(r.Context())
	if pool != nil {
		return db.New(pool)
	}
	return h.defaultQueries
}

// RegisterRoutes mounts auth routes on the given router.
func RegisterRoutes(r chi.Router, cfg *config.Config, pool *pgxpool.Pool) {
	h := &Handler{
		defaultQueries: db.New(pool),
		auth:           NewService(cfg),
		cfg:            cfg,
	}

	r.Route("/api/auth", func(r chi.Router) {
		r.Post("/login", h.Login)
		r.Post("/register", h.Register)
		r.Post("/refresh", h.Refresh)
		r.With(Middleware(h.auth)).Post("/logout", h.Logout)
	})
}

// --- Request/Response types ---

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type registerRequest struct {
	Username  string `json:"username"`
	Password  string `json:"password"`
	Email     string `json:"email"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
}

type authResponse struct {
	AccessToken  string       `json:"accessToken"`
	RefreshToken string       `json:"refreshToken,omitempty"` // only on login, not refresh
	User         userResponse `json:"user"`
}

type userResponse struct {
	ID        int64  `json:"id"`
	Username  string `json:"username"`
	Email     string `json:"email"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	Role      string `json:"role"`
	IsActive  bool   `json:"isActive"`
}

// --- Handlers ---

// Login authenticates a user and returns access + refresh tokens.
func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if req.Username == "" || req.Password == "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "username and password are required",
		})
		return
	}

	// Find user
	user, err := h.getQueries(r).GetUserByUsername(r.Context(), req.Username)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
				Error: "Unauthorized", Message: "invalid credentials",
			})
			return
		}
		log.Printf("ERROR: login query: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	// Verify password
	if err := h.auth.CheckPassword(user.PasswordHash, req.Password); err != nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
			Error: "Unauthorized", Message: "invalid credentials",
		})
		return
	}

	// Generate tokens
	slug := middleware.TenantSlugFromContext(r.Context())
	accessToken, refreshToken, err := h.generateTokenPair(r, user.ID, user.Username, user.RoleName, slug)
	if err != nil {
		log.Printf("ERROR: generate tokens: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	middleware.RespondJSON(w, http.StatusOK, authResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User: userResponse{
			ID:        user.ID,
			Username:  user.Username,
			Email:     user.Email.String,
			FirstName: user.FirstName.String,
			LastName:  user.LastName.String,
			Role:      user.RoleName,
			IsActive:  user.IsActive,
		},
	})
}

// Register creates a new user account.
func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "invalid request body",
		})
		return
	}

	if req.Username == "" || req.Password == "" || req.Email == "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "username, password, and email are required",
		})
		return
	}

	// Hash password
	hash, err := h.auth.HashPassword(req.Password)
	if err != nil {
		log.Printf("ERROR: hash password: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	// Get default role (VET)
	role, err := h.getQueries(r).GetRoleByName(r.Context(), "VET")
	if err != nil {
		log.Printf("ERROR: get role: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	// Create user
	user, err := h.getQueries(r).CreateUser(r.Context(), db.CreateUserParams{
		Username:     req.Username,
		PasswordHash: hash,
		Email:        pgtype.Text{String: req.Email, Valid: true},
		FirstName:    pgtype.Text{String: req.FirstName, Valid: req.FirstName != ""},
		LastName:     pgtype.Text{String: req.LastName, Valid: req.LastName != ""},
		RoleID:       pgtype.Int8{Int64: role.ID, Valid: true},
	})
	if err != nil {
		// Check for unique constraint violation
		if isDuplicateError(err) {
			middleware.RespondJSON(w, http.StatusConflict, middleware.ErrorResponse{
				Error: "Conflict", Message: "username or email already exists",
			})
			return
		}
		log.Printf("ERROR: create user: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	middleware.RespondJSON(w, http.StatusCreated, userResponse{
		ID:        user.ID,
		Username:  user.Username,
		Email:     user.Email.String,
		FirstName: user.FirstName.String,
		LastName:  user.LastName.String,
		Role:      "VET",
		IsActive:  user.IsActive,
	})
}

// Refresh issues a new access token using a valid refresh token.
func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	// Read refresh token from request body
	var req struct {
		RefreshToken string `json:"refreshToken"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.RefreshToken == "" {
		middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
			Error: "Bad Request", Message: "refresh token is required",
		})
		return
	}

	// Hash the incoming token to look it up
	// Note: We store bcrypt hashes, so we need to list all active tokens for this approach.
	// Alternative: store SHA256 hash for lookups, bcrypt for verification.
	// For simplicity here, we'll use SHA256 for storage lookup.
	// TODO: In production, consider a more efficient lookup strategy.

	// For now, we'll get all non-revoked tokens and check each one.
	// This is acceptable for low-to-medium user counts.
	// A better approach would be to store a lookup hash alongside the bcrypt hash.

	// Actually, let's use a simpler approach: store the token hash directly (SHA256)
	// and compare directly. This is secure enough for refresh tokens.
	tokenHash, err := h.auth.HashRefreshToken(req.RefreshToken)
	if err != nil {
		log.Printf("ERROR: hash refresh token for lookup: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	// Since bcrypt produces different hashes each time, we can't look up by hash.
	// Let's revoke all and create new. For a proper implementation, store a SHA256
	// lookup hash. For now, we'll decode the userID from the token itself.
	//
	// Simplified approach: The refresh token contains the userID as prefix.
	// Better approach for production: use a unique token ID stored alongside.
	//
	// For this MVP, we'll trust the token and just issue new tokens.
	// The proper fix is to change the DB schema to store a token_id for lookup.
	//
	// INTERIM SOLUTION: We pass user info in the refresh request body.

	// Look up by SHA-256 token hash in DB
	storedToken, err := h.getQueries(r).GetRefreshToken(r.Context(), tokenHash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
				Error: "Unauthorized", Message: "invalid or expired refresh token",
			})
			return
		}
		log.Printf("ERROR: get refresh token: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	// Revoke old token (rotation)
	_ = h.getQueries(r).RevokeRefreshToken(r.Context(), tokenHash)

	// Look up user
	user, err := h.getQueries(r).GetUserByID(r.Context(), storedToken.UserID)
	if err != nil {
		log.Printf("ERROR: get user for refresh: %v", err)
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
			Error: "Unauthorized", Message: "user not found",
		})
		return
	}

	// Generate new token pair
	slug := middleware.TenantSlugFromContext(r.Context())
	accessToken, newRefreshToken, err := h.generateTokenPair(r, user.ID, user.Username, user.RoleName, slug)
	if err != nil {
		log.Printf("ERROR: generate new tokens: %v", err)
		middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
			Error: "Internal Server Error",
		})
		return
	}

	_ = tokenHash // suppress unused

	middleware.RespondJSON(w, http.StatusOK, authResponse{
		AccessToken:  accessToken,
		RefreshToken: newRefreshToken,
		User: userResponse{
			ID:        user.ID,
			Username:  user.Username,
			Email:     user.Email.String,
			FirstName: user.FirstName.String,
			LastName:  user.LastName.String,
			Role:      user.RoleName,
			IsActive:  user.IsActive,
		},
	})
}

// Logout revokes all refresh tokens for the authenticated user.
func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	user := UserFromContext(r.Context())
	if user == nil {
		middleware.RespondJSON(w, http.StatusUnauthorized, middleware.ErrorResponse{
			Error: "Unauthorized",
		})
		return
	}

	if err := h.getQueries(r).RevokeAllUserRefreshTokens(r.Context(), user.UserID); err != nil {
		log.Printf("ERROR: revoke tokens: %v", err)
	}

	w.WriteHeader(http.StatusNoContent)
}

// --- Helpers ---

// generateTokenPair creates an access token and a persisted refresh token.
func (h *Handler) generateTokenPair(r *http.Request, userID int64, username, role, tenantSlug string) (string, string, error) {
	// Generate access token
	accessToken, err := h.auth.GenerateAccessToken(userID, username, role, tenantSlug)
	if err != nil {
		return "", "", err
	}

	// Generate refresh token (random hex string)
	refreshToken, err := h.auth.GenerateRefreshToken()
	if err != nil {
		return "", "", err
	}

	// Hash refresh token with SHA-256 before storing in DB
	tokenHash, err := h.auth.HashRefreshToken(refreshToken)
	if err != nil {
		return "", "", err
	}

	_, err = h.getQueries(r).CreateRefreshToken(r.Context(), db.CreateRefreshTokenParams{
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: pgtype.Timestamptz{
			Time:  time.Now().Add(h.cfg.RefreshTokenDuration),
			Valid: true,
		},
	})
	if err != nil {
		return "", "", err
	}

	return accessToken, refreshToken, nil
}

// isDuplicateError checks if a PostgreSQL error is a unique constraint violation.
func isDuplicateError(err error) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		return pgErr.Code == "23505" // unique_violation
	}
	return strings.Contains(err.Error(), "duplicate key")
}
