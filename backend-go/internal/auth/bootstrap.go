package auth

import (
	"context"
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iosifidis/vetcloud/internal/config"
	"github.com/iosifidis/vetcloud/internal/db"
)

// ValidateBootstrapAdmin checks whether initial admin credentials are provided and valid.
func ValidateBootstrapAdmin(username, password string) (bool, error) {
	u := strings.TrimSpace(username)
	if u == "" && password == "" {
		return false, nil
	}
	if u == "" || password == "" {
		return false, errors.New("both INITIAL_ADMIN_USERNAME and INITIAL_ADMIN_PASSWORD must be set")
	}
	if len(password) < 8 {
		return false, errors.New("INITIAL_ADMIN_PASSWORD must be at least 8 characters")
	}
	return true, nil
}

// EnsureInitialAdmin creates an initial ADMIN user ONLY when the users table is empty
// and valid INITIAL_ADMIN_USERNAME + INITIAL_ADMIN_PASSWORD env vars are configured.
func EnsureInitialAdmin(ctx context.Context, pool *pgxpool.Pool, cfg *config.Config, authSvc *Service) error {
	shouldSeed, err := ValidateBootstrapAdmin(cfg.InitialAdminUsername, cfg.InitialAdminPassword)
	if err != nil {
		return err
	}
	if !shouldSeed {
		return nil
	}

	var count int64
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM users`).Scan(&count); err != nil {
		return fmt.Errorf("count users for bootstrap: %w", err)
	}
	if count > 0 {
		return nil
	}

	queries := db.New(pool)
	role, err := queries.GetRoleByName(ctx, "ADMIN")
	if err != nil {
		return fmt.Errorf("lookup ADMIN role: %w", err)
	}

	hash, err := authSvc.HashPassword(cfg.InitialAdminPassword)
	if err != nil {
		return fmt.Errorf("hash initial admin password: %w", err)
	}

	email := strings.TrimSpace(cfg.InitialAdminEmail)
	_, err = queries.CreateUser(ctx, db.CreateUserParams{
		Username:     strings.TrimSpace(cfg.InitialAdminUsername),
		PasswordHash: hash,
		Email:        pgtype.Text{String: email, Valid: email != ""},
		FirstName:    pgtype.Text{String: "Admin", Valid: true},
		LastName:     pgtype.Text{String: "VetCloud", Valid: true},
		RoleID:       pgtype.Int8{Int64: role.ID, Valid: true},
	})
	if err != nil {
		return fmt.Errorf("create initial admin user: %w", err)
	}

	log.Printf("Bootstrap: created initial ADMIN user %q", strings.TrimSpace(cfg.InitialAdminUsername))
	return nil
}
