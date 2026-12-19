package settings

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/iosifidis/vetcloud/internal/auth"
	"github.com/iosifidis/vetcloud/internal/mailer"
	"github.com/iosifidis/vetcloud/internal/middleware"
)

// RegisterRoutes registers the settings API routes.
func RegisterRoutes(r chi.Router, svc *Service, authSvc *auth.Service) {
	// Public settings (used by login page and page shell for theme/SSO detection)
	r.Get("/api/settings/public", getPublicSettings(svc))

	r.Route("/api/settings", func(r chi.Router) {
		r.Use(auth.Middleware(authSvc))
		r.Use(auth.RequireRole("ADMIN"))

		r.Get("/oidc", getOIDCConfig(svc))
		r.Put("/oidc", saveOIDCConfig(svc))
		r.Put("/clinic", saveClinicSettings(svc))

		r.Get("/smtp", getSMTPConfig(svc))
		r.Put("/smtp", saveSMTPConfig(svc))
		r.Post("/smtp/test", sendTestSMTP(svc))
	})
}

func getOIDCConfig(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		resp, err := svc.GetOIDCConfigResponse(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to load OIDC config",
			})
			return
		}
		middleware.RespondJSON(w, http.StatusOK, resp)
	}
}

func saveOIDCConfig(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Enabled      bool   `json:"enabled"`
			IssuerURL    string `json:"issuerUrl"`
			ClientID     string `json:"clientId"`
			ClientSecret string `json:"clientSecret"` // empty = keep existing
		}

		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "invalid JSON",
			})
			return
		}

		if req.Enabled && (req.IssuerURL == "" || req.ClientID == "") {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "issuerUrl and clientId are required when OIDC is enabled",
			})
			return
		}

		if err := svc.SaveOIDCConfig(r.Context(), req.Enabled, req.IssuerURL, req.ClientID, req.ClientSecret); err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to save OIDC config",
			})
			return
		}

		// Return masked response
		resp, err := svc.GetOIDCConfigResponse(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to reload OIDC config",
			})
			return
		}
		middleware.RespondJSON(w, http.StatusOK, resp)
	}
}

func getPublicSettings(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		resp, err := svc.GetClinicSettings(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to load clinic settings",
			})
			return
		}
		middleware.RespondJSON(w, http.StatusOK, resp)
	}
}

func saveClinicSettings(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req ClinicSettings
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "invalid JSON",
			})
			return
		}

		if req.ClinicName == "" {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "clinicName is required",
			})
			return
		}

		if err := svc.SaveClinicSettings(r.Context(), &req); err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to save clinic settings",
			})
			return
		}

		// Return fresh settings
		resp, err := svc.GetClinicSettings(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to reload clinic settings",
			})
			return
		}
		middleware.RespondJSON(w, http.StatusOK, resp)
	}
}

func getSMTPConfig(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		resp, err := svc.GetSMTPConfigResponse(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to load SMTP config",
			})
			return
		}
		middleware.RespondJSON(w, http.StatusOK, resp)
	}
}

func saveSMTPConfig(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Enabled    bool   `json:"enabled"`
			Host       string `json:"host"`
			Port       int    `json:"port"`
			Username   string `json:"username"`
			Password   string `json:"password"`
			From       string `json:"from"`
			Encryption string `json:"encryption"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "invalid JSON",
			})
			return
		}

		cfg := &mailer.Config{
			Enabled:    req.Enabled,
			Host:       req.Host,
			Port:       req.Port,
			Username:   req.Username,
			Password:   req.Password,
			From:       req.From,
			Encryption: req.Encryption,
		}
		if cfg.Enabled {
			if err := mailer.ValidateConfig(*cfg); err != nil {
				middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
					Error: "Bad Request", Message: err.Error(),
				})
				return
			}
		}

		if err := svc.SaveSMTPConfig(r.Context(), cfg); err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to save SMTP config",
			})
			return
		}

		resp, err := svc.GetSMTPConfigResponse(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to reload SMTP config",
			})
			return
		}
		middleware.RespondJSON(w, http.StatusOK, resp)
	}
}

func sendTestSMTP(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			To string `json:"to"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.To == "" {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "recipient email 'to' is required",
			})
			return
		}

		cfg, err := svc.GetSMTPConfig(r.Context())
		if err != nil {
			middleware.RespondJSON(w, http.StatusInternalServerError, middleware.ErrorResponse{
				Error: "Internal Server Error", Message: "failed to load SMTP config",
			})
			return
		}
		if !cfg.Enabled {
			middleware.RespondJSON(w, http.StatusBadRequest, middleware.ErrorResponse{
				Error: "Bad Request", Message: "SMTP is not enabled",
			})
			return
		}

		subject := "Δοκιμαστικό Email — VetCloud"
		body := "Αυτό είναι ένα δοκιμαστικό email από το σύστημα κτηνιατρικής διαχείρισης VetCloud. Η ρύθμιση SMTP λειτουργεί κανονικά."
		if err := mailer.Send(r.Context(), *cfg, req.To, subject, body); err != nil {
			middleware.RespondJSON(w, http.StatusBadGateway, middleware.ErrorResponse{
				Error: "SMTP Error", Message: err.Error(),
			})
			return
		}

		middleware.RespondJSON(w, http.StatusOK, map[string]string{
			"message": "Το δοκιμαστικό email στάλθηκε επιτυχώς.",
		})
	}
}
