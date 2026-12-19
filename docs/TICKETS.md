# VetCloud — Execution Tickets

## Phase A: Stabilization, Design System & Core Touch-First Refactoring
- [ ] **TICKET-01: Cleanup & Security Baseline**
  - Consolidate `context/axiosConfig.js` into `api/client.js`, fix `TenantContext.jsx` base URL mismatch, remove duplicated `ClientSearchDropdown` and `react-big-calendar`.
  - Hash refresh tokens with SHA-256 in `backend-go/internal/auth`.
  - Align Go version in `backend-go/Dockerfile` (`golang:1.25-alpine`).
- [x] **TICKET-02: VetCare GR Design System, Dark Mode & Vitest Setup**
  - Configure `tailwind.config.js` (`darkMode: 'class'`, VetCare GR colors, `Inter` & `Source Code Pro`).
  - Create `ThemeContext` (persisted in `localStorage`) + reusable touch-first UI primitives (`Button`, `Input`, `Badge`, `Card`, `BottomSheetModal` with `rounded-xl`/`rounded-full` and `min-h-[48px]`).
  - Set up Vitest + React Testing Library in `frontend/`.
- [x] **TICKET-03: Touch-First Navigation Shell (`MainLayout.jsx`) & Auth Screens**
  - Build collapsible tablet sidebar (`72px`/`248px`), desktop sidebar, and mobile `64px` bottom tab bar + drawer.
  - Refactor `LoginPage`, `RegisterPage`, and `ProfilePage` matching `docs/mockups/Σύνδεση*` and `Προφίλ Ιατρού*`.
- [x] **TICKET-04: Clients & Patients Directory (Mobile Cards + Touch Filters)**
  - Refactor `ClientsPage` and `PatientsPage` matching `docs/mockups/Πελάτες & Ιδιοκτήτες*` (filter pills `Όλοι` / `Φροντιστές Αδέσποτων`, responsive cards `< lg`, atomic Client+Pet modal flow).
- [ ] **TICKET-05: Dedicated Patient Chart Route (`/patients/:id`)**
  - Promote `PatientHistoryModal` to `/patients/:id` matching `docs/mockups/Καρτέλα Ασθενούς*`.
  - Sticky header, microchip copy chip, critical alerts bar, touch-scrollable pill tabs (`SOAP`, `Εμβολιασμοί`, `Ταυτοποίηση`).
- [ ] **TICKET-06: Appointments Calendar (Tablet/Mobile Agenda) & Dashboard**
  - Refactor `AppointmentsPage` (7-day strip + agenda on mobile/tablet, FullCalendar on desktop) matching `docs/mockups/Ημερολόγιο Ραντεβού*`.
  - Refactor `DashboardPage` matching `docs/mockups/Πίνακας Ελέγχου*`.
- [ ] **TICKET-07: Admin Users & Settings Screens**
  - Refactor `UsersPage` and `TenantSettingsPage` with mobile cards and touch-friendly toggles (keep OIDC & Multi-tenant optional).

## Phase B: New Backend Modules & Mockup Parity
- [ ] **TICKET-08: Enhanced Core APIs (Search, Active Alerts, Dashboard KPIs, Resources, Password Change)**
- [ ] **TICKET-09: Vaccinations & Preventive Care Module (`DB + Go API + UI`)**
- [ ] **TICKET-10: Inventory & Medications Module (`DB + Go API + UI`)**
- [ ] **TICKET-11: Billing, Receipts & myDATA Readiness (`DB + Go API + UI`)**
- [ ] **TICKET-12: SMTP Configuration & Email Notification Service**
  - Settings UI (tab *«Email / SMTP»* στο `/settings/tenant`), AES-256-GCM storage, `POST /api/settings/smtp/test` και σύνδεση με τις υπενθυμίσεις εμβολιασμών/ραντεβού.
- [ ] **TICKET-13: In-App & Web Push Notifications (PWA)**
  - Πίνακας `notifications` + `push_subscriptions`, καμπανάκι/dropdown στο header, Service Worker + VAPID keys για tablet/mobile push alerts.
