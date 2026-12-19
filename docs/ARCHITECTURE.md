# VetCloud — Locked Architecture & API Contract

## 1. Active Stack
* **Backend**: `backend-go/` (Go 1.25, Chi v5, pgx/v5, sqlc v2, PostgreSQL 16). Το `backend/` (Java Spring Boot) θεωρείται deprecated.
* **Frontend**: `frontend/` (React 19, React Router v7, Vite 7, Tailwind CSS 3.4, Axios).
* **Reverse Proxy**: Caddy 2.

## 2. Architecture Rules
1. **Single API Client**: Όλες οι κλήσεις frontend γίνονται αποκλειστικά από `frontend/src/api/client.js` (με `VITE_API_URL` χωρίς διπλό `/api` prefix). Το `context/axiosConfig.js` καταργείται.
2. **Modular UI**: Οι σελίδες (`pages/*.jsx`) λειτουργούν ως containers που συνθέτουν μικρά components (`components/*`). Απαγορεύονται διπλότυπα `ClientSearchDropdown` και `PatientHistoryModal`.
3. **Single Calendar Library**: Επιλογή μίας βιβλιοθήκης (`@fullcalendar/react`) και αφαίρεση του `react-big-calendar`.
4. **Refresh Token Hashing**: Τα refresh tokens αποθηκεύονται στη `refresh_tokens.token_hash` ως **SHA-256 hash**, ποτέ ως raw token.
5. **Local-First & Optional Integrations**: Default λειτουργία σε `SINGLE_TENANT=true` χωρίς απαίτηση για OIDC/Authentik ή SMTP. Τα μυστικά SMTP/OIDC κρυπτογραφούνται με `backend-go/internal/crypto/aes.go` (AES-256-GCM) και δεν επιστρέφονται ποτέ σε plaintext.

## 3. Database Schema (Existing + Planned Phase B)
### Existing Core Tables (Locked)
* `roles`, `users`, `refresh_tokens`, `clients` (`is_stray_caretaker`, `afm`, `adt`, `balance`), `patients` (`microchip_number`, `is_dob_approximate`, `is_sterilized`, `is_deceased`), `resources`, `appointments`, `medical_records`, `patient_alerts`, `app_settings`.
* Catalog DB (multi-tenant optional): `tenants`, `tenant_settings`.

### Planned Phase B Migrations (`000005+`)
* `ALTER TABLE patients ADD COLUMN passport_number VARCHAR(50);`
* `ALTER TABLE users ADD COLUMN specialty VARCHAR(100), ADD COLUMN avatar_url TEXT;`
* `ALTER TABLE medical_records ADD COLUMN assessment TEXT, ADD COLUMN plan TEXT;` (για πλήρη S/O/A/P αντιστοίχιση με `symptoms`/`notes`/`diagnosis`/`treatment`).
* Νέα `app_settings` keys (χωρίς αλλαγή schema):
  * `smtp_enabled`, `smtp_host`, `smtp_port`, `smtp_username`, `smtp_password_enc`, `smtp_from`, `smtp_encryption` (`none`/`starttls`/`tls`).
* Νέοι πίνακες (μόνο σε Phase B tickets):
  * `vaccinations` (`id`, `patient_id`, `vet_id`, `product_name`, `lot_number`, `dose_route`, `administered_at`, `next_due_at`, `status`).
  * `invoices`, `invoice_items`, `payments`.
  * `inventory_items`, `inventory_lots`, `stock_movements`.
  * `notifications` (`id`, `user_id`, `type`, `title`, `body`, `link_url`, `is_read`, `created_at`).
  * `push_subscriptions` (`id`, `user_id`, `endpoint`, `p256dh_key`, `auth_key`, `created_at`).

## 4. Key API Endpoints (Active & Planned)
### Active
* `/api/auth/*`, `/api/clients/*`, `/api/patients/*` (+ `/alerts`), `/api/appointments/*`, `/api/medical-records/*`, `/api/dashboard/stats`, `/api/users/*`, `/api/settings/*`, `/api/health`, `/api/ready`.

### Phase B Planned
* `GET /api/search?q=` (cross-entity: clients, AFM, phone, microchips)
* `GET /api/alerts/active` (global dashboard alerts)
* `GET /api/resources` (rooms/equipment)
* `POST /api/users/me/password` (change password)
* `/api/vaccinations/*`, `/api/invoices/*`, `/api/inventory/*`
* `GET /api/settings/smtp`, `PUT /api/settings/smtp` (`ADMIN` — returns `secretSet: true/false`), `POST /api/settings/smtp/test` (`ADMIN`)
* `GET /api/notifications`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`
* `POST /api/notifications/push/subscribe`, `DELETE /api/notifications/push/unsubscribe`
