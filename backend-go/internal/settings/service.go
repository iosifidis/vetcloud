// Package settings manages application-level key-value configuration
// stored in the app_settings table (e.g. OIDC configuration).
package settings

import (
	"context"
	"fmt"
	"strconv"
	"strings"

	"github.com/iosifidis/vetcloud/internal/crypto"
	"github.com/iosifidis/vetcloud/internal/db"
	"github.com/iosifidis/vetcloud/internal/mailer"
)

const (
	KeyOIDCEnabled         = "oidc_enabled"
	KeyOIDCIssuerURL       = "oidc_issuer_url"
	KeyOIDCClientID        = "oidc_client_id"
	KeyOIDCClientSecretEnc = "oidc_client_secret_enc"

	KeyClinicName     = "clinic_name"
	KeyPrimaryColor   = "primary_color"
	KeySecondaryColor = "secondary_color"
	KeyLogoURL        = "logo_url"
	KeyEnabledModules = "enabled_modules"

	KeySMTPEnabled     = "smtp_enabled"
	KeySMTPHost        = "smtp_host"
	KeySMTPPort        = "smtp_port"
	KeySMTPUsername    = "smtp_username"
	KeySMTPPasswordEnc = "smtp_password_enc"
	KeySMTPFrom        = "smtp_from"
	KeySMTPEncryption  = "smtp_encryption"
)

// ClinicSettings holds public clinic details + theme info + OIDC enablement status.
type ClinicSettings struct {
	ClinicName     string   `json:"clinicName"`
	PrimaryColor   string   `json:"primaryColor"`
	SecondaryColor string   `json:"secondaryColor"`
	LogoURL        string   `json:"logoUrl"`
	EnabledModules []string `json:"enabledModules"`
	OIDCEnabled    bool     `json:"oidcEnabled"`
}

// OIDCConfig holds the OIDC provider settings for this installation.
type OIDCConfig struct {
	Enabled      bool   `json:"enabled"`
	IssuerURL    string `json:"issuerUrl"`
	ClientID     string `json:"clientId"`
	// ClientSecret is never returned to the client — only used internally
	ClientSecret string `json:"-"`
}

// OIDCConfigResponse is the safe version returned via API (secret masked).
type OIDCConfigResponse struct {
	Enabled      bool   `json:"enabled"`
	IssuerURL    string `json:"issuerUrl"`
	ClientID     string `json:"clientId"`
	SecretSet    bool   `json:"secretSet"` // true if a secret has been saved
}

// SMTPConfigResponse is the safe version returned via API (password masked).
type SMTPConfigResponse struct {
	Enabled    bool   `json:"enabled"`
	Host       string `json:"host"`
	Port       int    `json:"port"`
	Username   string `json:"username"`
	From       string `json:"from"`
	Encryption string `json:"encryption"`
	SecretSet  bool   `json:"secretSet"`
}

// Service provides access to app-level settings.
type Service struct {
	q      *db.Queries
	encKey []byte
}

// NewService creates a new settings service.
func NewService(q *db.Queries, encKey []byte) *Service {
	return &Service{q: q, encKey: encKey}
}

// GetOIDCConfig loads and decrypts the OIDC configuration from the database.
func (s *Service) GetOIDCConfig(ctx context.Context) (*OIDCConfig, error) {
	cfg := &OIDCConfig{}

	enabled, err := s.q.GetSetting(ctx, KeyOIDCEnabled)
	if err == nil {
		cfg.Enabled = enabled == "true"
	}

	issuerURL, err := s.q.GetSetting(ctx, KeyOIDCIssuerURL)
	if err == nil {
		cfg.IssuerURL = issuerURL
	}

	clientID, err := s.q.GetSetting(ctx, KeyOIDCClientID)
	if err == nil {
		cfg.ClientID = clientID
	}

	secretEnc, err := s.q.GetSetting(ctx, KeyOIDCClientSecretEnc)
	if err == nil && secretEnc != "" {
		plaintext, err := crypto.Decrypt(s.encKey, secretEnc)
		if err != nil {
			return nil, fmt.Errorf("decrypt OIDC secret: %w", err)
		}
		cfg.ClientSecret = plaintext
	}

	return cfg, nil
}

// GetOIDCConfigResponse returns the safe (masked) version for API responses.
func (s *Service) GetOIDCConfigResponse(ctx context.Context) (*OIDCConfigResponse, error) {
	cfg, err := s.GetOIDCConfig(ctx)
	if err != nil {
		return nil, err
	}
	return &OIDCConfigResponse{
		Enabled:   cfg.Enabled,
		IssuerURL: cfg.IssuerURL,
		ClientID:  cfg.ClientID,
		SecretSet: cfg.ClientSecret != "",
	}, nil
}

// SaveOIDCConfig encrypts the client secret and persists all OIDC settings.
func (s *Service) SaveOIDCConfig(ctx context.Context, enabled bool, issuerURL, clientID, clientSecret string) error {
	enabledStr := "false"
	if enabled {
		enabledStr = "true"
	}

	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyOIDCEnabled, Value: enabledStr}); err != nil {
		return fmt.Errorf("save oidc_enabled: %w", err)
	}
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyOIDCIssuerURL, Value: issuerURL}); err != nil {
		return fmt.Errorf("save oidc_issuer_url: %w", err)
	}
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyOIDCClientID, Value: clientID}); err != nil {
		return fmt.Errorf("save oidc_client_id: %w", err)
	}

	// Only update secret if a new one is provided (empty = keep existing)
	if clientSecret != "" {
		enc, err := crypto.Encrypt(s.encKey, clientSecret)
		if err != nil {
			return fmt.Errorf("encrypt OIDC secret: %w", err)
		}
		if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyOIDCClientSecretEnc, Value: enc}); err != nil {
			return fmt.Errorf("save oidc_client_secret_enc: %w", err)
		}
	}

	return nil
}

// GetClinicSettings retrieves the clinic public settings and OIDC status.
func (s *Service) GetClinicSettings(ctx context.Context) (*ClinicSettings, error) {
	settings := &ClinicSettings{
		ClinicName:     "VetCloud",
		PrimaryColor:   "#3b82f6",
		SecondaryColor: "#1e40af",
		LogoURL:        "",
		EnabledModules: []string{"appointments", "clients", "patients", "records", "users"},
		OIDCEnabled:    false,
	}

	if name, err := s.q.GetSetting(ctx, KeyClinicName); err == nil && name != "" {
		settings.ClinicName = name
	}
	if pColor, err := s.q.GetSetting(ctx, KeyPrimaryColor); err == nil && pColor != "" {
		settings.PrimaryColor = pColor
	}
	if sColor, err := s.q.GetSetting(ctx, KeySecondaryColor); err == nil && sColor != "" {
		settings.SecondaryColor = sColor
	}
	if logo, err := s.q.GetSetting(ctx, KeyLogoURL); err == nil {
		settings.LogoURL = logo
	}
	if modulesStr, err := s.q.GetSetting(ctx, KeyEnabledModules); err == nil && modulesStr != "" {
		parts := strings.Split(modulesStr, ",")
		var cleaned []string
		for _, part := range parts {
			part = strings.TrimSpace(part)
			if part != "" {
				cleaned = append(cleaned, part)
			}
		}
		if len(cleaned) > 0 {
			settings.EnabledModules = cleaned
		}
	}
	if oidcEnabled, err := s.q.GetSetting(ctx, KeyOIDCEnabled); err == nil {
		settings.OIDCEnabled = oidcEnabled == "true"
	}

	return settings, nil
}

// SaveClinicSettings persists the clinic public settings.
func (s *Service) SaveClinicSettings(ctx context.Context, cs *ClinicSettings) error {
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyClinicName, Value: cs.ClinicName}); err != nil {
		return fmt.Errorf("save clinic_name: %w", err)
	}
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyPrimaryColor, Value: cs.PrimaryColor}); err != nil {
		return fmt.Errorf("save primary_color: %w", err)
	}
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeySecondaryColor, Value: cs.SecondaryColor}); err != nil {
		return fmt.Errorf("save secondary_color: %w", err)
	}
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyLogoURL, Value: cs.LogoURL}); err != nil {
		return fmt.Errorf("save logo_url: %w", err)
	}

	modulesStr := strings.Join(cs.EnabledModules, ",")
	if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeyEnabledModules, Value: modulesStr}); err != nil {
		return fmt.Errorf("save enabled_modules: %w", err)
	}

	return nil
}

// GetSMTPConfig loads and decrypts the SMTP configuration from app_settings.
func (s *Service) GetSMTPConfig(ctx context.Context) (*mailer.Config, error) {
	cfg := &mailer.Config{
		Port:       587,
		Encryption: mailer.EncryptionStartTLS,
	}

	if enabled, err := s.q.GetSetting(ctx, KeySMTPEnabled); err == nil {
		cfg.Enabled = enabled == "true"
	}
	if host, err := s.q.GetSetting(ctx, KeySMTPHost); err == nil {
		cfg.Host = host
	}
	if portStr, err := s.q.GetSetting(ctx, KeySMTPPort); err == nil && portStr != "" {
		if p, err := strconv.Atoi(portStr); err == nil && p > 0 {
			cfg.Port = p
		}
	}
	if user, err := s.q.GetSetting(ctx, KeySMTPUsername); err == nil {
		cfg.Username = user
	}
	if from, err := s.q.GetSetting(ctx, KeySMTPFrom); err == nil {
		cfg.From = from
	}
	if enc, err := s.q.GetSetting(ctx, KeySMTPEncryption); err == nil && enc != "" {
		cfg.Encryption = enc
	}
	if pwEnc, err := s.q.GetSetting(ctx, KeySMTPPasswordEnc); err == nil && pwEnc != "" {
		plain, err := crypto.Decrypt(s.encKey, pwEnc)
		if err != nil {
			return nil, fmt.Errorf("decrypt SMTP password: %w", err)
		}
		cfg.Password = plain
	}

	return cfg, nil
}

// GetSMTPConfigResponse returns the safe (masked) SMTP settings for API responses.
func (s *Service) GetSMTPConfigResponse(ctx context.Context) (*SMTPConfigResponse, error) {
	cfg, err := s.GetSMTPConfig(ctx)
	if err != nil {
		return nil, err
	}
	return &SMTPConfigResponse{
		Enabled:    cfg.Enabled,
		Host:       cfg.Host,
		Port:       cfg.Port,
		Username:   cfg.Username,
		From:       cfg.From,
		Encryption: cfg.Encryption,
		SecretSet:  cfg.Password != "",
	}, nil
}

// SaveSMTPConfig encrypts the password (if non-empty) and persists SMTP settings.
func (s *Service) SaveSMTPConfig(ctx context.Context, cfg *mailer.Config) error {
	enabledStr := "false"
	if cfg.Enabled {
		enabledStr = "true"
	}
	if cfg.Port <= 0 {
		cfg.Port = 587
	}
	if cfg.Encryption == "" {
		cfg.Encryption = mailer.EncryptionStartTLS
	}

	pairs := []db.UpsertSettingParams{
		{Key: KeySMTPEnabled, Value: enabledStr},
		{Key: KeySMTPHost, Value: cfg.Host},
		{Key: KeySMTPPort, Value: strconv.Itoa(cfg.Port)},
		{Key: KeySMTPUsername, Value: cfg.Username},
		{Key: KeySMTPFrom, Value: cfg.From},
		{Key: KeySMTPEncryption, Value: cfg.Encryption},
	}

	for _, pair := range pairs {
		if err := s.q.UpsertSetting(ctx, pair); err != nil {
			return fmt.Errorf("save %s: %w", pair.Key, err)
		}
	}

	if cfg.Password != "" {
		enc, err := crypto.Encrypt(s.encKey, cfg.Password)
		if err != nil {
			return fmt.Errorf("encrypt SMTP password: %w", err)
		}
		if err := s.q.UpsertSetting(ctx, db.UpsertSettingParams{Key: KeySMTPPasswordEnc, Value: enc}); err != nil {
			return fmt.Errorf("save smtp_password_enc: %w", err)
		}
	}

	return nil
}
