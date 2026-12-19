# VetCloud (VetCare GR) — Functional Specification

## 1. Όραμα & Στόχος
Μετασχηματισμός του VetCloud σε ένα **tablet-first / mobile-friendly** σύστημα διαχείρισης κτηνιατρείου (PIMS) βασισμένο στο **VetCare GR Design System** (Light & Dark mode, στρογγυλεμένα και μεγάλα touch targets `>= 44–48px`), πάνω στο υπάρχον Go backend (`backend-go/`).

## 2. Deployment & Auth Modes
* **Default Mode (Local / Single-Tenant):** `SINGLE_TENANT=true`, ένας βασικός χρήστης (`VET`/`ADMIN`), authentication με τοπικό username/password (JWT + Refresh token). Το σύστημα πρέπει να λειτουργεί πλήρως χωρίς να απαιτείται OIDC ή SMTP.
* **Optional Modes:**
  * **Multi-tenancy:** Ενεργοποιείται μέσω `SINGLE_TENANT=false` (subdomain slug lookup στο `vetcloud_catalog`).
  * **OIDC / Authentik SSO:** Προαιρετική ρύθμιση από το UI του Admin (`/settings/tenant`), χωρίς να επηρεάζει το τοπικό login.

## 3. Ρόλοι Χρηστών (RBAC)
* **VET (`Κτηνίατρος`)**: Διαχείριση πελατών, ασθενών, ραντεβού, ιατρικού ιστορικού (SOAP), alerts και προφίλ.
* **ADMIN (`Διαχειριστής`)**: Όλα τα δικαιώματα του `VET` + διαχείριση χρηστών (`/users`) και ρυθμίσεων κλινικής/OIDC/SMTP (`/settings/tenant`).
* **CLIENT (`Ιδιοκτήτης`)**: Πρόσβαση μόνο στα δικά του ζώα και ραντεβού (μέσω OIDC/SSO provisioning).

## 4. Core Scope (Phase A — Υπάρχοντα APIs + Refactoring)
* **US-01 Auth & Profile**: Τοπικό Login (JWT + Refresh), προαιρετικό OIDC/SSO, Logout, προβολή/ενημέρωση προφίλ, αλλαγή θέματος (Light/Dark) σε `localStorage`.
* **US-02 Admin Users & Settings**: Λίστα/δημιουργία/ενεργοποίηση/απενεργοποίηση/διαγραφή χρηστών, ρυθμίσεις branding & modules (σε Single-Tenant default).
* **US-03 Clients & Pets**: CRUD πελατών, φίλτρο *«Φροντιστής Αδέσποτων»*, αναζήτηση (Όνομα/Τηλέφωνο/ΑΦΜ), γρήγορη προσθήκη κατοικιδίου.
* **US-04 Patient Chart (`/patients/:id`)**: Αυτόνομη σελίδα καρτέλας ασθενούς (όχι modal) με sticky header, critical alerts banner (`Αλλεργία`, `Επιθετικό`), copy-to-clipboard Microchip, status στείρωσης/απώλειας και tabs.
* **US-05 Appointments & Calendar**: Ενιαία βιβλιοθήκη ημερολογίου (`@fullcalendar/react`). Σε tablet/mobile: 7-day strip + κάθετη timeline agenda. Σε desktop: day/week/month grid.
* **US-06 Medical Records (SOAP)**: Καταγραφή επισκέψεων και προβολή χρονολογικού ιστορικού ασθενούς.
* **US-07 Dashboard**: KPI κάρτες, επόμενο ραντεβού, quick actions.

## 5. Extended Scope (Phase B — Νέα Backend & Frontend Modules)
* **EX-01 Enhanced Patient & Profile Fields**: `passport_number` στον ασθενή, `specialty`/`avatar_url` στον χρήστη, αλλαγή κωδικού από το προφίλ, ωράριο κλινικής.
* **EX-02 Enhanced Dashboard & Global Search**: Διευρυμένα stats (είδη, νέοι πελάτες μήνα, φροντιστές αδέσποτων), `/api/alerts/active`, global search (`πελάτης`, `τηλέφωνο`, `ΑΦΜ`, `microchip`), endpoint `/api/resources`.
* **EX-03 Vaccinations & Preventive Care**: Πλήρες module εμβολιασμών/αποπαρασιτώσεων (lot, δοσολογία, επόμενη δόση, status badges `Ενεργό`/`Λήγει Σύντομα`/`Εκπρόθεσμο`).
* **EX-04 Billing & Invoices**: Τιμολόγηση/αποδείξεις συνδεδεμένες με πελάτη/ΑΦΜ και προετοιμασία για myDATA.
* **EX-05 Inventory & Medications**: Αποθήκη φαρμάκων/εμβολίων, lot tracking και low-stock warnings.
* **EX-06 Notifications & SMTP**:
  * **SMTP Configuration (Admin Settings)**: Δυνατότητα καταχώρησης SMTP server (`host`, `port`, `username`, `password`, `from_email`, `encryption`: none/STARTTLS/TLS) και αποστολής test email.
  * **In-App Notifications**: Κέντρο ειδοποιήσεων (καμπανάκι στο top header) για επερχόμενα ραντεβού, κρίσιμα alerts ασθενών, ληγμένους εμβολιασμούς και χαμηλό απόθεμα.
  * **Web Push Notifications**: Προαιρετική ενεργοποίηση push notifications σε tablet/κινητό (PWA Service Worker + VAPID keys) ώστε ο κτηνίατρος να ειδοποιείται ακόμα και όταν η εφαρμογή είναι στο παρασκήνιο.
