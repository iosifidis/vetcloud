# VetCloud — Codebase & Google Stitch Mockups Audit

> **Audit Scope:** Read-only architectural, data-model, API, frontend, and UI/UX audit of the existing `vetcloud` repository and the new Google Stitch mockups in `docs/mockups/`.  
> **Target Direction:** Tablet-first / mobile-friendly clinical workflow (primary usage on tablets & phones, secondary on desktop) with VetCare GR design system, Light/Dark mode, and touch-friendly controls.

---

## 1. Project Structure & Tech Stack

### 1.1 Exact Folder Structure

```text
vetcloud/
├── backend/                          # Legacy/unused Java Spring Boot 3.4.1 / Java 21 project (not wired in docker-compose)
├── backend-go/                       # Active Go REST API (Chi + pgx/v5 + sqlc)
│   ├── cmd/
│   │   ├── server/main.go            # HTTP server entrypoint, middleware, & route registration
│   │   └── vetcloud-admin/main.go    # Multi-tenant admin CLI
│   ├── db/
│   │   ├── catalog_queries/tenants.sql
│   │   ├── migrations/               # golang-migrate SQL migrations (000001..000004)
│   │   ├── queries/                  # sqlc SQL query files (9 domain files)
│   │   └── sqlc.yaml
│   ├── internal/
│   │   ├── appointment/handler.go
│   │   ├── auth/                     # handler.go, middleware.go, middleware_test.go, service.go, service_test.go
│   │   ├── catalog/                  # sqlc-generated catalog DB models & queries
│   │   ├── client/handler.go
│   │   ├── config/config.go
│   │   ├── crypto/                   # aes.go, aes_test.go (AES-256-GCM for OIDC secret)
│   │   ├── dashboard/handler.go
│   │   ├── db/                       # sqlc-generated tenant DB models & queries
│   │   ├── domain/                   # enums.go, errors.go
│   │   ├── helpers/pgtype.go
│   │   ├── medicalrecord/handler.go
│   │   ├── middleware/               # cors.go, middleware.go, tenant_context.go
│   │   ├── oidcauth/                 # handler.go, service.go (Authentik/OIDC SSO)
│   │   ├── patient/                  # handler.go, alert_handler.go
│   │   ├── settings/                 # handler.go, service.go (clinic & OIDC settings)
│   │   ├── tenant/                   # manager.go, middleware.go, settings_handler.go, super_handler.go
│   │   └── user/handler.go
│   ├── Dockerfile
│   ├── go.mod
│   └── go.sum
├── database/docker-compose.yml
├── docs/
│   ├── deployment.md
│   └── mockups/                      # VetCare GR design system + 20 HTML mockups (10 Desktop + 10 Mobile)
├── frontend/                         # Active React SPA
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.js             # Primary Axios instance with 401 refresh queue
│   │   │   └── index.js              # Domain API wrappers (authAPI, clientsAPI, patientsAPI, etc.)
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── appointments/         # AppointmentCard, AppointmentForm, ClientSearchDropdown, StatusButton, StatusChangeModal
│   │   │   ├── clients/              # ClientForm, ClientTable
│   │   │   ├── dashboard/            # NextAppointmentCard, StatsCard
│   │   │   ├── medical/              # MedicalRecordCard, MedicalRecordForm
│   │   │   ├── patients/             # PatientCard, PatientForm
│   │   │   ├── shared/               # ConfirmDialog, LoadingSpinner, Modal
│   │   │   ├── ClientSearchDropdown.jsx   # Duplicated component
│   │   │   ├── MainLayout.jsx
│   │   │   ├── MedicalRecordModal.jsx
│   │   │   ├── PatientHistory.jsx
│   │   │   ├── PatientHistoryModal.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── constants/appointments.js
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── TenantContext.jsx
│   │   │   └── axiosConfig.js        # Legacy duplicated Axios instance (hardcoded localhost:8080)
│   │   ├── hooks/                    # useAppointments, useClients, useDashboard, useDebounce, useMedicalRecords, usePatients, useUsers
│   │   ├── pages/                    # 10 page components
│   │   ├── utils/date.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── eslint.config.js
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── Caddyfile
├── Caddyfile.production
├── Dockerfile.caddy
├── docker-compose.yml
├── docker-compose.production.yml
├── README.md
└── user_stories.md
```

### 1.2 Tech Stack & Versions

| Layer | Technology / Library | Version | Notes |
|---|---|---|---|
| **Backend Language** | Go | `1.25.0` (`go.mod`), `golang:1.22-alpine` in `backend-go/Dockerfile` | Active backend (`backend-go/`) |
| **HTTP Router** | `github.com/go-chi/chi/v5` | `v5.3.0` | REST routing & middleware |
| **Database Driver** | `github.com/jackc/pgx/v5` | `v5.9.2` | Connection pooling (`pgxpool`) |
| **SQL Codegen** | `sqlc` | `v2` (`db/sqlc.yaml`) | Generates `internal/db` & `internal/catalog` |
| **Auth / Crypto** | `github.com/golang-jwt/jwt/v5`, `golang.org/x/crypto`, `github.com/coreos/go-oidc/v3` | `v5.3.1`, `v0.52.0`, `v3.19.0` | HS256 JWT, bcrypt, OIDC |
| **Database** | PostgreSQL | `16-alpine` (`docker-compose.yml`) | `pims_db` (tenant) + `vetcloud_catalog` (multi-tenant) |
| **Reverse Proxy** | Caddy | `2-alpine` | TLS & subdomain routing |
| **Frontend Framework** | React + React DOM | `^19.2.0` | SPA |
| **Routing** | `react-router-dom` | `^7.11.0` | Client-side routing |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^7.2.4` (`^5.1.1`) | Dev server on `:5173`, static `dist/` |
| **CSS / UI Framework** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.1`, `^8.5.6`, `^10.4.23` | Utility-first CSS; no component library (MUI/Bootstrap) |
| **Calendar Libraries** | `@fullcalendar/react` (+ `daygrid`, `timegrid`, `interaction`) **AND** `react-big-calendar` | `^6.1.20` / `^1.19.4` | Both installed; `react-big-calendar` CSS imported in `App.jsx` |
| **HTTP & Dates** | `axios`, `date-fns` | `^1.13.2`, `^4.1.0` | API calls & date formatting |
| **Legacy Backend** | Spring Boot / Java (in `backend/`) | `3.4.1` / Java `21` | Unused legacy artifact; superseded by `backend-go/` |

### 1.3 Authentication, Roles & State Management

- **Authentication (Backend):**
  - **JWT (HS256):** `auth.Service` signs access tokens with claims `user_id`, `username`, `role`, `tenant_slug`, `iss: "vetcloud"`, `iat`, `exp`.
  - **Refresh Tokens:** 32-byte random hex stored in `refresh_tokens` (`token_hash` currently stores the raw token for direct DB lookup) with rotation on `/api/auth/refresh` and revocation on `/api/auth/logout`.
  - **OIDC / SSO:** `oidcauth` supports Authentik/OIDC authorization code flow with `HttpOnly` `oidc_state` and `oidc_nonce` cookies, auto-provisioning pet owners with the `CLIENT` role and linking `users.client_id`.
  - **Roles:** Seeded in `roles` table:
    - `VET`: `{"READ_PATIENT","WRITE_PATIENT","CREATE_APPOINTMENT"}`
    - `ADMIN`: `{"ADMIN_ACCESS","READ_PATIENT","WRITE_PATIENT","CREATE_APPOINTMENT"}`
    - `CLIENT`: `{VIEW_OWN_PATIENTS,VIEW_OWN_APPOINTMENTS}`
    - Super-admin tenant provisioning routes use `X-Super-Admin-Key` header (`tenant.RequireSuperAdmin`).
- **Multi-Tenancy:**
  - Controlled by `SINGLE_TENANT` env var. In multi-tenant mode, `tenant.Middleware` resolves the subdomain slug against `vetcloud_catalog` and injects the tenant's `*pgxpool.Pool` into request context.
- **Frontend State Management:**
  - **No global store** (no Redux/Zustand/React Query).
  - `AuthContext` (`frontend/src/context/AuthContext.jsx`) persists `user`, `token`, and `refreshToken` in `localStorage` and exposes `login`, `register`, `logout`, `isAuthenticated`, and `tenantSlug` (decoded via `atob` from JWT).
  - `TenantContext` (`frontend/src/context/TenantContext.jsx`) fetches `/api/settings/public` on mount, injects CSS custom properties `--color-primary` and `--color-secondary` onto `document.documentElement`, sets `document.title`, and exposes `isModuleEnabled(moduleName)`.
  - Domain data is managed per-page via custom hooks (`useAppointments`, `useClients`, `usePatients`, `useMedicalRecords`, `useUsers`, `useDashboard`) backed by `useState`/`useEffect`.

---

## 2. Existing Data Model & API Inventory

### 2.1 Tenant Database Schema (`backend-go/db/migrations/000001_init_schema.up.sql` & `000004_oidc.up.sql`)

| Table | Fields & Types | Relationships & Constraints |
|---|---|---|
| `roles` | `id` (`BIGSERIAL PK`), `name` (`VARCHAR(50) UNIQUE NOT NULL`), `permissions` (`TEXT[] NOT NULL DEFAULT '{}'`) | Referenced by `users.role_id`. Seeded: `VET`, `ADMIN`, `CLIENT`. |
| `users` | `id` (`BIGSERIAL PK`), `username` (`VARCHAR(100) UNIQUE NOT NULL`), `password_hash` (`VARCHAR(255) NOT NULL`), `email` (`VARCHAR(255)`), `first_name` (`VARCHAR(100)`), `last_name` (`VARCHAR(100)`), `is_active` (`BOOLEAN NOT NULL DEFAULT true`), `role_id` (`BIGINT`), `client_id` (`BIGINT`), `oidc_sub` (`TEXT`), `created_at` (`TIMESTAMPTZ`), `updated_at` (`TIMESTAMPTZ`) | `role_id → roles(id)`, `client_id → clients(id) ON DELETE SET NULL`, unique partial index on `oidc_sub`. |
| `refresh_tokens` | `id` (`BIGSERIAL PK`), `user_id` (`BIGINT NOT NULL`), `token_hash` (`VARCHAR(255) UNIQUE NOT NULL`), `expires_at` (`TIMESTAMPTZ NOT NULL`), `created_at` (`TIMESTAMPTZ`), `revoked_at` (`TIMESTAMPTZ`) | `user_id → users(id) ON DELETE CASCADE`. |
| `clients` | `id` (`BIGSERIAL PK`), `first_name` (`VARCHAR(100) NOT NULL`), `last_name` (`VARCHAR(100) NOT NULL`), `email` (`VARCHAR(255) UNIQUE NOT NULL`), `phone` (`VARCHAR(50)`), `address` (`TEXT`), `afm` (`VARCHAR(20) UNIQUE`), `adt` (`VARCHAR(20)`), `gdpr_consent` (`BOOLEAN DEFAULT false`), `balance` (`NUMERIC(10,2) NOT NULL DEFAULT 0`), `is_stray_caretaker` (`BOOLEAN DEFAULT false`), `created_at`, `updated_at` | One-to-many with `patients`, `appointments`; optional link from `users.client_id`. |
| `patients` | `id` (`BIGSERIAL PK`), `client_id` (`BIGINT NOT NULL`), `name` (`VARCHAR(100) NOT NULL`), `species` (`VARCHAR(20) NOT NULL`), `breed` (`VARCHAR(100)`), `sex` (`VARCHAR(10)`), `birth_date` (`DATE`), `is_dob_approximate` (`BOOLEAN DEFAULT false`), `microchip_number` (`VARCHAR(15) UNIQUE`), `microchip_date` (`DATE`), `is_sterilized` (`BOOLEAN`), `sterilization_date` (`DATE`), `weight` (`REAL`), `is_deceased` (`BOOLEAN DEFAULT false`), `created_at`, `updated_at` | `client_id → clients(id) ON DELETE CASCADE`. |
| `resources` | `id` (`BIGSERIAL PK`), `name` (`VARCHAR(100) UNIQUE NOT NULL`), `type` (`VARCHAR(20) NOT NULL`), `color_code` (`VARCHAR(7)`) | Referenced by `appointments.resource_id`. |
| `appointments` | `id` (`BIGSERIAL PK`), `client_id` (`BIGINT NOT NULL`), `patient_id` (`BIGINT NOT NULL`), `vet_id` (`BIGINT`), `resource_id` (`BIGINT`), `start_time` (`TIMESTAMPTZ NOT NULL`), `end_time` (`TIMESTAMPTZ NOT NULL`), `reason` (`TEXT`), `notes` (`TEXT`), `status` (`VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED'`), `type` (`VARCHAR(20) NOT NULL`), `created_at`, `updated_at` | `client_id → clients(id)`, `patient_id → patients(id)`, `vet_id → users(id)`, `resource_id → resources(id)`. |
| `medical_records` | `id` (`BIGSERIAL PK`), `appointment_id` (`BIGINT UNIQUE`), `patient_id` (`BIGINT NOT NULL`), `diagnosis` (`TEXT`), `treatment` (`TEXT`), `notes` (`TEXT`), `symptoms` (`TEXT`), `weight` (`DOUBLE PRECISION`), `temperature` (`DOUBLE PRECISION`), `created_at`, `updated_at` | `appointment_id → appointments(id)` (1:1 optional), `patient_id → patients(id)`. |
| `patient_alerts` | `id` (`BIGSERIAL PK`), `patient_id` (`BIGINT NOT NULL`), `alert_type` (`VARCHAR(50) NOT NULL`), `description` (`TEXT NOT NULL`), `severity` (`VARCHAR(20) NOT NULL DEFAULT 'MEDIUM'`), `is_active` (`BOOLEAN DEFAULT true`), `created_at` (`TIMESTAMPTZ`) | `patient_id → patients(id) ON DELETE CASCADE`. |
| `app_settings` | `key` (`TEXT PK`), `value` (`TEXT NOT NULL`), `updated_at` (`TIMESTAMPTZ`) | Key-value store for OIDC & clinic settings (`clinic_name`, `primary_color`, `secondary_color`, `logo_url`, `enabled_modules`, `oidc_*`). |

### 2.2 Catalog Database Schema (`backend-go/db/migrations/000003_catalog.up.sql`)

| Table | Fields & Types | Relationships & Constraints |
|---|---|---|
| `tenants` | `id` (`BIGSERIAL PK`), `name` (`TEXT NOT NULL`), `slug` (`TEXT UNIQUE NOT NULL`), `db_url` (`TEXT NOT NULL`), `plan` (`TEXT NOT NULL DEFAULT 'basic'`), `is_active` (`BOOLEAN NOT NULL DEFAULT TRUE`), `owner_email` (`TEXT NOT NULL`), `created_at` (`TIMESTAMPTZ`) | Subdomain slug lookup table (`vetcloud_catalog`). |
| `tenant_settings` | `tenant_id` (`BIGINT PK`), `clinic_name` (`TEXT`), `primary_color` (`TEXT DEFAULT '#3b82f6'`), `secondary_color` (`TEXT DEFAULT '#1e40af'`), `logo_url` (`TEXT`), `enabled_modules` (`TEXT[]`), `updated_at` (`TIMESTAMPTZ`) | `tenant_id → tenants(id) ON DELETE CASCADE`. |

### 2.3 Backend REST Endpoints Inventory

#### Health & Public Settings
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `GET` | `/api/health` | — | `{ status, time }` | Public |
| `GET` | `/api/ready` | — | `{ status }` or `{ status, error }` | Public |
| `GET` | `/api/settings/public` | — | `ClinicSettings` (`clinicName`, `primaryColor`, `secondaryColor`, `logoUrl`, `enabledModules`, `oidcEnabled`) | Public |
| `GET` | `/api/tenant/settings/` | — | `{ clinicName, primaryColor, secondaryColor, logoUrl, enabledModules }` (multi-tenant only) | Public |

#### Authentication & OIDC (`/api/auth`)
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | `{ username, password }` | `{ accessToken, refreshToken, user: userResponse }` | Public |
| `POST` | `/api/auth/register` | `{ username, password, email, firstName, lastName }` | `userResponse` (assigns `VET` role) | Public |
| `POST` | `/api/auth/refresh` | `{ refreshToken }` | `{ accessToken, refreshToken, user: userResponse }` | Public |
| `POST` | `/api/auth/logout` | — | `204 No Content` | Authenticated |
| `GET` | `/api/auth/oidc/login` | — | `302 Redirect` to OIDC provider | Public |
| `GET` | `/api/auth/oidc/callback` | Query: `code`, `state` | `302 Redirect` to `/auth/callback?oidc_token=...` | Public |

#### Clients (`/api/clients`)
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `GET` | `/api/clients/` | Optional query `?search=` | `[]clientResponse` (includes `petCount`) | Authenticated |
| `POST` | `/api/clients/` | `clientRequest` (`firstName`, `lastName`, `email`, `phone`, `address`, `afm`, `adt`, `gdprConsent`, `isStrayCaretaker`) | `clientResponse` | Authenticated |
| `GET` | `/api/clients/{id}` | — | `clientResponse` | Authenticated |
| `PUT` | `/api/clients/{id}` | `clientRequest` | `clientResponse` | Authenticated |
| `DELETE` | `/api/clients/{id}` | — | `204 No Content` | Authenticated |
| `POST` | `/api/clients/{id}/patients` | `patientRequest` | `patientResponse` | Authenticated |

#### Patients & Alerts (`/api/patients`)
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `GET` | `/api/patients/` | — | `[]patientResponse` (with `ownerFirstName`, `ownerLastName`) | Authenticated |
| `GET` | `/api/patients/{id}` | — | `patientResponse` | Authenticated |
| `PUT` | `/api/patients/{id}` | `patientRequest` | `patientResponse` | Authenticated |
| `DELETE` | `/api/patients/{id}` | — | `204 No Content` | Authenticated |
| `GET` | `/api/patients/owner/{ownerId}` | — | `[]patientResponse` | Authenticated |
| `PUT` | `/api/patients/{id}/status` | — (no body read; marks deceased) | `patientResponse` | Authenticated |
| `PUT` | `/api/patients/{id}/owner/{ownerId}` | — | `patientResponse` | Authenticated |
| `GET` | `/api/patients/{id}/alerts` | — | `[]alertResponse` | Authenticated |
| `POST` | `/api/patients/{id}/alerts` | `alertRequest` (`alertType`, `description`, `severity`, `isActive`) | `alertResponse` | Authenticated |
| `PUT` | `/api/patients/alerts/{alertId}` | `alertRequest` | `alertResponse` | Authenticated |
| `DELETE` | `/api/patients/alerts/{alertId}` | — | `204 No Content` | Authenticated |

#### Appointments (`/api/appointments`)
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `GET` | `/api/appointments/` | — | `[]appointmentResponse` (with client, patient, vet fields) | Authenticated |
| `POST` | `/api/appointments/` | `appointmentRequest` (`clientId`, `patientId`, `vetId`, `resourceId`, `startTime`, `endTime`, `reason`, `notes`, `status`, `type`) | `appointmentResponse` | Authenticated |
| `GET` | `/api/appointments/search` | Query `?q=` | `[]appointmentResponse` | Authenticated |
| `GET` | `/api/appointments/next` | — | `appointmentResponse` or `null` | Authenticated |
| `GET` | `/api/appointments/{id}` | — | `appointmentResponse` | Authenticated |
| `PUT` | `/api/appointments/{id}` | `appointmentRequest` | `appointmentResponse` | Authenticated |
| `DELETE` | `/api/appointments/{id}` | — | `204 No Content` | Authenticated |

#### Medical Records (`/api/medical-records`)
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `POST` | `/api/medical-records/` | `recordRequest` (`appointmentId`, `patientId`, `diagnosis`, `treatment`, `notes`, `symptoms`, `weight`, `temperature`) | `recordResponse` | Authenticated |
| `GET` | `/api/medical-records/appointment/{appointmentId}` | — | `recordResponse` | Authenticated |
| `GET` | `/api/medical-records/patient/{patientId}` | — | `[]recordResponse` (with `appointmentType`, `visitDate`) | Authenticated |
| `GET` | `/api/medical-records/client/{clientId}` | — | `[]recordResponse` (with `appointmentType`, `visitDate`, `patientName`) | Authenticated |
| `PUT` | `/api/medical-records/{id}` | `recordRequest` | `recordResponse` | Authenticated |

#### Dashboard, Users & Admin Settings
| Method | Path | Request DTO | Response DTO | Required Role |
|---|---|---|---|---|
| `GET` | `/api/dashboard/stats` | — | `{ totalClients, totalPatients, todayAppointments, weekAppointments }` | Authenticated |
| `GET` | `/api/users/vets` | — | `[]userResponse` | Authenticated |
| `GET` | `/api/users/{id}` | — | `userDetailResponse` (`userResponse` + `rolePermissions`) | Owner or `ADMIN` |
| `PUT` | `/api/users/{id}` | `{ email, firstName, lastName, isActive }` (`isActive` ADMIN-only) | `userResponse` | Owner or `ADMIN` |
| `GET` | `/api/users/` | — | `[]userResponse` | `ADMIN` |
| `POST` | `/api/users/` | `{ username, password, email, firstName, lastName, roleName }` | `userResponse` | `ADMIN` |
| `DELETE` | `/api/users/{id}` | — | `204 No Content` | `ADMIN` |
| `GET` | `/api/settings/oidc` | — | `{ enabled, issuerUrl, clientId, secretSet }` | `ADMIN` |
| `PUT` | `/api/settings/oidc` | `{ enabled, issuerUrl, clientId, clientSecret }` | `{ enabled, issuerUrl, clientId, secretSet }` | `ADMIN` |
| `PUT` | `/api/settings/clinic` | `ClinicSettings` | `ClinicSettings` | `ADMIN` |
| `PUT` | `/api/tenant/settings/` | `{ clinicName, primaryColor, secondaryColor, logoUrl, enabledModules }` | `{ clinicName, primaryColor, secondaryColor, logoUrl, enabledModules }` | `ADMIN` (multi-tenant) |
| `GET/POST/DELETE` | `/api/super/tenants/*` | `CreateTenantParams` | `Tenant` / `204` | `X-Super-Admin-Key` |

---

## 3. Existing Frontend Inventory

### 3.1 Pages & Routes (`frontend/src/App.jsx`)

| Route | Page Component | Access | Purpose |
|---|---|---|---|
| `/login` | `LoginPage.jsx` | Public | Username/password login + conditional OIDC SSO button |
| `/register` | `RegisterPage.jsx` | Public | Self-registration (`VET` role) |
| `/auth/callback` | `OIDCCallbackPage.jsx` | Public | Captures `oidc_token` query param & logs user in |
| `/` | `DashboardPage.jsx` | Protected | Stats cards, next appointment, quick appointment modal, patient history |
| `/appointments` | `AppointmentsPage.jsx` | Protected | Calendar/schedule view, appointment CRUD, status transitions, patient history |
| `/clients` | `ClientsPage.jsx` | Protected | Client directory, client CRUD, pet creation, medical record modal |
| `/patients` | `PatientsPage.jsx` | Protected | Patient search & table, opens `PatientHistoryModal` |
| `/financials` | Inline `FinancialsPage` in `App.jsx` | Protected | Placeholder text ("Financial reports and analytics coming soon...") |
| `/users` | `UsersPage.jsx` | Protected (`ADMIN`) | Staff list, create/activate/deactivate/delete users |
| `/profile` | `ProfilePage.jsx` | Protected | View/edit own user profile |
| `/settings/tenant` | `TenantSettingsPage.jsx` | Protected (`ADMIN`) | Clinic branding, enabled modules, OIDC configuration |

### 3.2 Key Components
- **Layout & Navigation:** `MainLayout.jsx`, `ProtectedRoute.jsx`
- **Appointments:** `AppointmentCard.jsx`, `AppointmentForm.jsx`, `ClientSearchDropdown.jsx`, `StatusButton.jsx`, `StatusChangeModal.jsx`
- **Clients & Patients:** `ClientForm.jsx`, `ClientTable.jsx`, `PatientCard.jsx`, `PatientForm.jsx`, `PatientHistoryModal.jsx`, `PatientHistory.jsx`
- **Medical:** `MedicalRecordCard.jsx`, `MedicalRecordForm.jsx`, `MedicalRecordModal.jsx`
- **Dashboard & Shared:** `StatsCard.jsx`, `NextAppointmentCard.jsx`, `Modal.jsx`, `ConfirmDialog.jsx`, `LoadingSpinner.jsx`

### 3.3 Current Styling, Dark Mode & Responsiveness Gaps
- **Styling Approach:** Plain Tailwind CSS v3 (`tailwind.config.js` has empty `theme.extend: {}`) with `bg-gray-100` canvas, `bg-gray-900` fixed left sidebar (`w-64`), `rounded-md`/`rounded-lg` corners, and inline CSS variables `--color-primary` / `--color-secondary`.
- **Dark Mode Support:** **None.** Zero `dark:` utility classes or `darkMode` config exist in `tailwind.config.js` or `frontend/src/`.
- **Tablet / Mobile Responsiveness Gaps:**
  1. `MainLayout.jsx` uses a `md:` (`768px`) breakpoint for a hamburger drawer, with **no bottom navigation bar** on mobile/tablet and no collapsible rail on tablet.
  2. `PatientsPage.jsx` uses a fixed `w-96` search input and a raw `<table>` without `overflow-x-auto` or mobile card layout, causing horizontal overflow on phones and narrow tablets.
  3. `ClientTable.jsx` renders a multi-column `<table>` on all screen sizes instead of switching to touch-friendly cards on mobile/tablet.
  4. Touch targets are undersized: inputs and buttons commonly use `py-2`, `px-3`, `text-sm`, and small icon buttons (`text-2xl` `×` without `min-h-[44px] min-w-[44px]`).
  5. `Modal.jsx` uses centered `max-h-[90vh]` dialogs on all viewports rather than full-screen/bottom-sheet drawers on mobile.

---

## 4. Mockups Audit (`docs/mockups/`)

### 4.1 Complete File Inventory (21 Files)
1. `vetcare_gr_design_system.md` — VetCare GR Design System specification (Light & Dark tokens, Inter + Source Code Pro typography, 4px/8px grid, Greek clinical terminology).
2. `Πίνακας Ελέγχου (Desktop).html` & `Πίνακας Ελέγχου (Mobile).html`
3. `Ημερολόγιο Ραντεβού (Desktop).html` & `Ημερολόγιο Ραντεβού (Mobile).html`
4. `Πελάτες & Ιδιοκτήτες (Desktop).html` & `Πελάτες & Ιδιοκτήτες (Mobile).html`
5. `Καρτέλα Ασθενούς (Desktop).html` & `Καρτέλα Ασθενούς (Mobile).html`
6. `Εμβολιασμοί & Αποπαρασιτώσεις (Desktop).html` & `Εμβολιασμοί & Αποπαρασιτώσεις (Mobile).html`
7. `Τιμολόγηση & Αποδείξεις (Desktop).html` & `Τιμολόγηση & Αποδείξεις (Mobile).html`
8. `Αποθήκη & Φάρμακα (Desktop).html` & `Αποθήκη & Φάρμακα (Mobile).html`
9. `Διαχείριση Χρηστών (Desktop).html` & `Διαχείριση Χρηστών (Mobile).html`
10. `Προφίλ Ιατρού & Ρυθμίσεις (Desktop).html` & `Προφίλ Ιατρού & Ρυθμίσεις (Mobile).html`
11. `Σύνδεση (Desktop).html` & `Σύνδεση (Mobile).html`

### 4.2 Screen-by-Screen Mapping & Backend Gap Analysis

| Mockup Screen (Desktop + Mobile) | UI Sections, Navigation & Actions | Existing Frontend & Backend Mapping | Missing Backend / Frontend Support (Gaps) |
|---|---|---|---|
| **Σύνδεση** (Login) | Split-screen clinical hero (Desktop), compact card (Mobile), Dark mode toggle, Username/Password form, "Ξεχάσατε τον κωδικό;" link. | `LoginPage.jsx` → `POST /api/auth/login` (+ OIDC SSO). | **Forgot Password** flow (`Ξεχάσατε τον κωδικό;`) has no backend endpoint or email service; Dark Mode toggle missing. |
| **Πίνακας Ελέγχου** (Dashboard) | 4 KPI cards (Today's Appointments, Active Patients with dog/cat split, Monthly New Clients with stray caretaker count, Daily Revenue €), Clinical Alerts feed, Today's Next Appointments + "Καρτέλα", Quick Actions (`Νέος Πελάτης`, `Νέος Εμβολιασμός`, `Εγγραφή SOAP`, `Έλεγχος Microchip`), Global Search bar, Notifications bell. | `DashboardPage.jsx` → `GET /api/dashboard/stats`, `GET /api/appointments/next`. | `GET /api/dashboard/stats` lacks **completed/pending breakdown, species split, monthly new clients, stray caretaker count, and daily revenue (€)**. No **global cross-entity search** endpoint (by phone/AFM/microchip), no **global active alerts** endpoint (`GET /api/alerts/active`), no **notifications** system. |
| **Ημερολόγιο Ραντεβού** (Calendar) | Day/Week/Month switcher, mobile 7-day strip (`Δε 7`–`Κυ 13`), time-slot grid / mobile timeline cards, "+ Νέο Ραντεβού" modal/sheet. | `AppointmentsPage.jsx` → `GET/POST/PUT/DELETE /api/appointments`, `GET /api/users/vets`, `GET /api/clients`. | Backend `resources` table exists in schema (`000001`), but **no `/api/resources` CRUD/list endpoint** exists for room/equipment filtering. |
| **Πελάτες & Ιδιοκτήτες** (Clients) | Filter tabs (`Όλοι`, `Φροντιστές Αδέσποτων` with counts), search by Name/Phone/AFM, table (Desktop) / cards (Mobile), linked pets chips, "+ Νέος Πελάτης & Κατοικίδιο" modal, "+ Ζώο" quick-add. | `ClientsPage.jsx` → `GET/POST/PUT/DELETE /api/clients`, `POST /api/clients/{id}/patients`. | Combined single-step **"New Client + Pet" atomic flow** is two separate API calls currently; mobile card layout missing. |
| **Καρτέλα Ασθενούς** (Patient Chart) | Patient header (species, breed, weight, microchip copy chip), owner link card, critical medical alerts banner + `+ Προσθήκη Ειδοποίησης`, 3 tabs: **Ιατρικό Ιστορικό (SOAP)**, **Εμβολιασμοί & Θεραπείες**, **Στοιχεία Ταυτοποίησης** (Microchip + Passport `GR-01-...`), inline SOAP form, "+ Νέος Εμβολιασμός / Θεραπεία" modal (`Σκεύασμα`, `Lot`, `Δοσολογία & Οδός`, `Ημ. Χορήγησης`, `Επόμενη Δόση`, `Κτηνίατρος`). | `PatientsPage.jsx` + `PatientHistoryModal.jsx` → `GET/PUT /api/patients/{id}`, `/api/patients/{id}/alerts`, `/api/medical-records/patient/{id}`. | **No dedicated Patient Detail route (`/patients/:id`)**; **Vaccinations & Treatments/Deworming** table & API do not exist; **Passport number** (`Διαβατήριο`) field does not exist on `patients`; `medical_records` lacks explicit **SOAP** (`S/O/A/P`) separation. |
| **Εμβολιασμοί & Αποπαρασιτώσεις** | Status filter pills (`Όλα`, `Εκπρόθεσμο`, `Λήγει Σύντομα`, `Ενεργό`), batch reminder CTA (`Μαζική Αποστολή Υπενθυμίσεων`), per-row `Αποστολή Υπενθύμισης (SMS/Email)`. | **None.** | **100% new module:** requires `vaccinations` / `treatments` tables, expiry status queries, and SMS/Email reminder integration. |
| **Τιμολόγηση & Αποδείξεις** (Billing & Receipts) | Client auto-fill (AFM, address), line-item invoice builder (`Περιγραφή`, `Ποσ.`, `Τιμή Μον.`, `Σύνολο`), POS payment (`Εξόφληση POS`), Greek AADE **myDATA** submission (`Έκδοση & Αποστολή myDATA`). | Placeholder `FinancialsPage` in `App.jsx`; `clients.balance` column in DB. | **100% new module:** requires `invoices`, `invoice_items`, `payments` tables, receipt numbering, and myDATA API integration. |
| **Αποθήκη & Φάρμακα** (Inventory) | Stock table/cards with Category, Lot number, Quantity, Expiry date, Status (`Χαμηλό Απόθεμα`, `Επαρκές`), `+ Νέα Παραλαβή Αποθέματος`, `+ Παραγγελία`. | **None.** | **100% new module:** requires `inventory_items`, `inventory_lots`, `stock_movements` tables and REST endpoints. |
| **Διαχείριση Χρηστών** (Users) | Staff list (table/cards), role badges (`VET`, `ADMIN`), active toggles, `+ Νέος Χρήστης`. | `UsersPage.jsx` → `/api/users/*` (`ADMIN` only). | Mobile card layout missing; role permissions display/editing not exposed in UI. |
| **Προφίλ Ιατρού & Ρυθμίσεις** | Personal info (`Ονοματεπώνυμο`, `Email`, `Ειδικότητα`, `Αλλαγή Φωτογραφίας`), App Appearance (`Εναλλαγή Θέματος` Light/Dark), Security & Clinic Hours (`Νέος Κωδικός`, `Ωράριο Κλινικής`). | `ProfilePage.jsx` + `TenantSettingsPage.jsx` → `PUT /api/users/{id}`, `/api/settings/*`. | `users` table lacks **`specialty`**, **`avatar_url`**; `PUT /api/users/{id}` cannot **change password**; no **clinic opening hours** setting; no **theme preference** persistence. |

---

## 5. Touch-First & Refactoring Gap Analysis

### 5.1 Tablet-First / Mobile-Friendly Workflow Refactoring
1. **Navigation Shell (`MainLayout.jsx`):**
   - **Mobile (`< 768px`):** Add a fixed `64px` bottom tab bar (4 primary tabs: Αρχική, Ημερολόγιο, Ασθενείς, Πελάτες) + sticky `64px` top header + slide-over drawer for secondary modules (Εμβολιασμοί, Τιμολόγηση, Αποθήκη, Ρυθμίσεις).
   - **Tablet (`768px–1024px`):** Support a collapsible icon-rail sidebar (`72px` collapsed / `248px` expanded) so clinical charts and calendars retain horizontal space in portrait/landscape orientation.
2. **Responsive Data Views:**
   - Replace desktop-only `<table>` layouts (`PatientsPage.jsx`, `ClientTable.jsx`, `UsersPage.jsx`) with responsive card lists below `lg` (`1024px`) and horizontal scroll wrappers where tables remain.
3. **Modals → Bottom Sheets on Touch Devices:**
   - Refactor `Modal.jsx` to render as a full-width bottom sheet (`rounded-t-2xl` / `max-h-[92vh]`) on mobile/tablet portrait and centered dialog on desktop.
4. **Dedicated Patient Chart Route (`/patients/:id`):**
   - Promote `PatientHistoryModal` to a full page (`/patients/:id`) with sticky patient/alert header and touch-scrollable tabs (`SOAP`, `Εμβολιασμοί`, `Ταυτοποίηση`) so vets on tablets can chart without cramped nested modals.
5. **Calendar Consolidation:**
   - Standardize on a single calendar library (remove `react-big-calendar` or `@fullcalendar/*`) and default mobile/tablet to a **7-day strip + agenda/timeline list** rather than a dense 7-column desktop grid.

### 5.2 UI & Design Token Changes (VetCare GR + Touch Targets)
- **Color & Theme Tokens (`tailwind.config.js` & `index.css`):**
  - Enable `darkMode: 'class'` in `tailwind.config.js`.
  - Adopt VetCare GR tokens: Light canvas `#F8FAFC`, card `#FFFFFF`, border `#E2E8F0`, Primary Teal `#0F766E`; Dark canvas `#0B1120`, card `#111827`, border `#334155`, Primary Teal `#14B8A6`; Semantic Sage `#10B981`, Amber `#F59E0B`, Coral Red `#EF4444`.
  - Load `Inter` and `Source Code Pro` (with `tabular-nums` for ΑΦΜ, microchip numbers, dates, and currency).
- **Touch Target & Spacing Standards:**
  - **Minimum Target Size:** Enforce `min-h-[44px]` (prefer `48px` / `h-12`) on all primary buttons, form inputs, select dropdowns, tab pills, and list row actions, and `min-w-[44px] min-h-[44px]` on icon-only buttons (close `×`, edit, delete).
  - **Border Radius:** Upgrade inputs/buttons/cards from `rounded-md` / `rounded-lg` to `rounded-xl` (`12px`) for cards/inputs/buttons and `rounded-full` (pill) for status badges, filter chips, and primary CTAs where appropriate.
  - **Spacing:** Use `gap-3` / `gap-4` (`12px–16px`) between adjacent interactive controls to prevent mis-taps on tablets, and `p-4 md:p-6` card padding.

### 5.3 Technical Debt, Duplicated Logic & Missing Automated Tests
1. **Duplicated Axios Clients:** Both `frontend/src/api/client.js` (with token refresh queue and `VITE_API_URL`) and `frontend/src/context/axiosConfig.js` (hardcoded `http://localhost:8080`, `window.location.reload()` on 401) exist and are both imported across pages/components. Consolidate everything onto `api/client.js`.
2. **Duplicated Components & Monolithic Pages:**
   - `ClientSearchDropdown` is implemented **3 times** (`components/ClientSearchDropdown.jsx`, `components/appointments/ClientSearchDropdown.jsx`, and inline in `AppointmentsPage.jsx`).
   - `PatientHistoryModal` is implemented **twice** (`components/PatientHistoryModal.jsx` and inline in `AppointmentsPage.jsx`).
   - `AppointmentsPage.jsx` (~1,600 lines), `ClientsPage.jsx` (~1,150 lines), and `DashboardPage.jsx` (~950 lines) bypass the modular components in `components/appointments/` and `components/clients/`.
3. **API Base URL Mismatch:** `TenantContext.jsx` appends `/api` in its fallback (`http://localhost:8080/api`), whereas `api/client.js` uses `http://localhost:8080` and prepends `/api/...` in every call.
4. **Refresh Token Storage:** `backend-go/internal/auth/handler.go` stores raw refresh tokens in `refresh_tokens.token_hash` instead of a cryptographic hash (e.g., SHA-256).
5. **Legacy Backend Directory:** `backend/` (Java Spring Boot) remains in the repository alongside `backend-go/` and should be archived or removed to avoid confusion.
6. **Missing Automated Tests:**
   - **Frontend:** **0 test files** (no Vitest, Jest, React Testing Library, or Playwright/Cypress).
   - **Backend (`backend-go/`):** Only **3 unit test files** exist (`internal/auth/service_test.go`, `internal/auth/middleware_test.go`, `internal/crypto/aes_test.go`). **Zero** unit or integration tests exist for `client`, `patient`, `appointment`, `medicalrecord`, `dashboard`, `user`, `settings`, `oidcauth`, or `tenant` handlers.
