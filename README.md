# VetCloud (VetCare GR) — Veterinary Practice Management System

Σύγχρονο, **local-first & touch-first** σύστημα διαχείρισης κτηνιατρικής κλινικής (PIMS), σχεδιασμένο για απρόσκοπτη χρήση σε **tablet, κινητό και desktop** με πλήρες ελληνικό περιβάλλον, Light/Dark mode, και προαιρετικές δυνατότητες multi-tenancy, SSO (OIDC), SMTP email και Web Push ειδοποιήσεων.

Για το ελληνικό εγχειρίδιο χρήσης για κτηνιάτρους και προσωπικό, δείτε το [docs/MANUAL.md](docs/MANUAL.md).

---

## Αρχιτεκτονική & Δομή Project

```text
vetcloud/
├── backend-go/               # Go 1.25 REST API (Chi v5, pgx/v5, sqlc)
│   ├── cmd/
│   │   ├── server/           # Κύριο API server binary
│   │   └── vetcloud-admin/   # CLI διαχείρισης multi-tenant βάσεων
│   ├── db/
│   │   ├── migrations/       # SQL migrations (000001..000009)
│   │   └── queries/          # SQL queries για sqlc / internal/db
│   └── internal/
│       ├── adminexport/      # Ασφαλής JSON εξαγωγή δεδομένων (ADMIN)
│       ├── appointment/      # Ραντεβού & ημερολόγιο
│       ├── auth/             # JWT + SHA-256 refresh tokens + Admin bootstrap
│       ├── billing/          # Αποδείξεις, Τιμολόγια, Πληρωμές & myDATA readiness
│       ├── client/           # Πελάτες & Φροντιστές αδέσποτων
│       ├── crypto/           # AES-256-GCM κρυπτογράφηση μυστικών (OIDC/SMTP)
│       ├── dashboard/        # Στατιστικά & KPIs κλινικής
│       ├── inventory/        # Αποθήκη, φάρμακα & κινήσεις αποθέματος
│       ├── mailer/           # Προαιρετικός SMTP mailer (STARTTLS/TLS)
│       ├── medicalrecord/    # Κλινικές σημειώσεις SOAP
│       ├── notification/     # In-App ειδοποιήσεις & Web Push subscriptions
│       ├── oidcauth/         # Προαιρετικό OIDC / Authentik SSO
│       ├── patient/          # Ασθενείς, microchip, διαβατήριο & κρίσιμα alerts
│       ├── resource/         # Ιατρικοί πόροι / αίθουσες
│       ├── search/           # Καθολική αναζήτηση πελατών & ασθενών
│       ├── settings/         # Ρυθμίσεις κλινικής, OIDC & SMTP
│       ├── tenant/           # Προαιρετικό multi-tenancy
│       ├── user/             # Διαχείριση χρηστών & αλλαγή κωδικού
│       └── vaccination/      # Εμβολιασμοί, αποπαρασιτώσεις & υπενθυμίσεις
├── frontend/                 # React 19 + Vite 7 + Tailwind CSS (VetCare GR)
│   ├── public/               # PWA manifest.webmanifest & Service Worker (sw.js)
│   └── src/
│       ├── api/              # Ενιαίος Axios client & API modules
│       ├── components/       # UI primitives (Button, Input, Badge, Card, BottomSheetModal)
│       ├── context/          # AuthContext, TenantContext, ThemeContext
│       └── pages/            # Όλες οι σελίδες & Vitest unit tests
├── docs/
│   ├── MANUAL.md             # Εγχειρίδιο χρήσης (Ελληνικά)
│   ├── ARCHITECTURE.md       # Τεχνική αρχιτεκτονική
│   └── screenshots/          # Φάκελος για στιγμιότυπα οθόνης του manual
├── Caddyfile                 # Reverse proxy (Development / Local)
├── Caddyfile.production      # Reverse proxy (Production HTTPS)
├── docker-compose.yml        # Τοπική εκκίνηση (Single-Tenant default)
└── docker-compose.production.yml
```

---

## Γρήγορη Εκκίνηση με Docker Compose (Local / Single-Tenant Default)

Από προεπιλογή, το VetCloud εκτελείται σε **Single-Tenant mode (`SINGLE_TENANT=true`)** για μία κλινική χωρίς εξωτερικές εξαρτήσεις.

### 1. Προετοιμασία `.env`

```bash
cp .env.example .env
```

Ρυθμίστε τα βασικά μυστικά στο `.env`:
- `JWT_SECRET`: τυχαία συμβολοσειρά τουλάχιστον 32 χαρακτήρων (`openssl rand -hex 32`)
- `CRYPTO_KEY` (ή `ENCRYPTION_KEY`): ακριβώς 64 hex χαρακτήρες (`openssl rand -hex 32`)
- `POSTGRES_PASSWORD`: ισχυρός κωδικός βάσης δεδομένων
- **Πρώτος Admin / Initial Admin Bootstrap (προαιρετικά, μόνο αν η βάση έχει 0 χρήστες):**
  ```env
  INITIAL_ADMIN_USERNAME=admin
  INITIAL_ADMIN_EMAIL=admin@clinic.gr
  INITIAL_ADMIN_PASSWORD=change-this-strong-password
  ```
  > **Σημείωση:** Το migration `000002_seed_data.up.sql` εισάγει δοκιμαστικούς χρήστες (`vet1`, `vet2`, `admin` με κωδικό `password`). Επειδή το `INITIAL_ADMIN_*` εκτελείται **μόνο όταν ο πίνακας `users` είναι άδειος (0 εγγραφές)**, σε βάσεις που έχουν ήδη τα seed data είτε διαγράψτε τους demo χρήστες (`DELETE FROM users WHERE username IN ('vet1', 'vet2', 'admin');`) και επανεκκινήστε το backend για καθαρό bootstrap, είτε αλλάξτε άμεσα τον κωδικό του `admin` μετά τη σύνδεση.

### 2. Εκκίνηση υπηρεσιών

```bash
docker compose up -d --build
```

Η εφαρμογή γίνεται διαθέσιμη μέσω Caddy στο `http://localhost` (ή απευθείας το frontend dev server στο `http://localhost:5173` και το Go API στο `http://localhost:8080`).

> **Αυτόματα Migrations:** Τα SQL migrations (`backend-go/db/migrations/*.up.sql`) εκτελούνται **αυτόματα στην εκκίνηση του backend** (πριν τη δημιουργία του αρχικού admin), καταγράφοντας τις εφαρμοσμένες εκδόσεις στον πίνακα `schema_migrations`.

### Troubleshooting / Manual Migration

Σε περίπτωση που χρειαστεί να εκτελέσετε χειροκίνητα τα SQL migrations στη βάση δεδομένων (π.χ. για αποσφαλμάτωση):

```bash
for f in backend-go/db/migrations/*.up.sql; do
  docker compose exec -T db psql -U admin -d pims_db < "$f"
done
```

#### Backfill `schema_migrations` (για προϋπάρχουσες βάσεις)

Αν τα migrations είχαν εφαρμοστεί χειροκίνητα με `psql` πριν προστεθούν τα αυτόματα migrations, καταχωρίστε τα στον πίνακα `schema_migrations` ώστε να μην ξανατρέξουν:

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (version) VALUES
  ('000001_init_schema.up.sql'),
  ('000002_seed_data.up.sql'),
  ('000003_catalog.up.sql'),
  ('000004_oidc.up.sql'),
  ('000005_enhanced_core.up.sql'),
  ('000006_vaccinations.up.sql'),
  ('000007_inventory.up.sql'),
  ('000008_billing.up.sql'),
  ('000009_notifications.up.sql')
ON CONFLICT (version) DO NOTHING;
```

#### Firewall (`ferm` / Docker bridge)

Αν τα Docker containers αποτυγχάνουν σε DNS resolution ή πρόσβαση στο internet κατά το build ή τα ACME challenges, βεβαιωθείτε ότι στο `chain FORWARD` του firewall (`ferm`) επιτρέπονται οι συνδέσεις `ESTABLISHED,RELATED` και τα Docker bridge interfaces (`docker0`, `br-+`):

```ferm
chain FORWARD {
    policy DROP;
    mod state state INVALID DROP;
    mod state state (ESTABLISHED RELATED) ACCEPT;
    interface (docker0 br-+) ACCEPT;
    outerface (docker0 br-+) ACCEPT;
}
```

---

## Προαιρετικές Ρυθμίσεις (Multi-Tenancy, OIDC, SMTP, Web Push)

Όλες οι παρακάτω λειτουργίες είναι **αυστηρά προαιρετικές** — η κλινική λειτουργεί κανονικά τοπικά και χωρίς αυτές:

- **Multi-Tenancy (`SINGLE_TENANT=false`)**: Απαιτείται `CATALOG_DATABASE_URL` και `SUPER_ADMIN_KEY`. Χρησιμοποιήστε το `backend-go/cmd/vetcloud-admin` για αρχικοποίηση νέων tenant βάσεων.
- **OIDC / Authentik SSO**: Ενεργοποιείται δυναμικά από το UI (**Ρυθμίσεις Ιατρείου → OIDC / Authentik SSO**) ή με `OIDC_REDIRECT_URL`. Τα client secrets αποθηκεύονται κρυπτογραφημένα με AES-256-GCM (`CRYPTO_KEY`).
- **SMTP Email Υπενθυμίσεις**: Ρυθμίζεται από το UI (**Ρυθμίσεις Ιατρείου → Email / SMTP**) με υποστήριξη `STARTTLS (587)`, `TLS (465)` ή `none (25)` και κουμπί δοκιμαστικής αποστολής. Ο κωδικός SMTP κρυπτογραφείται με AES-256-GCM και δεν επιστρέφεται ποτέ στα GET responses.
- **Web Push & PWA**: Περιλαμβάνει `frontend/public/manifest.webmanifest` και `frontend/public/sw.js`. Οι χρήστες μπορούν να ενεργοποιήσουν ειδοποιήσεις από το **Προφίλ Ιατρού**.

---

## Ασφαλή Αντίγραφα Ασφαλείας (Backup & Restore)

### 1. Πλήρες Backup & Restore Βάσης Δεδομένων (CLI)

Δεν υπάρχει web endpoint μεταφόρτωσης SQL για λόγους ασφαλείας. Για πλήρες backup/restore της PostgreSQL 16 χρησιμοποιήστε τα επίσημα εργαλεία `pg_dump` και `pg_restore`:

```bash
# Backup (custom format, συμπιεσμένο)
docker compose exec -T db pg_dump -U admin -d pims_db -Fc > vetcloud-backup-$(date +%F).dump

# Restore σε νέα/καθαρή βάση
cat vetcloud-backup-2026-12-19.dump | docker compose exec -T db pg_restore -U admin -d pims_db --clean --if-exists
```

### 2. Ασφαλής Εξαγωγή Δεδομένων JSON από το UI (Admin)

Οι διαχειριστές (`ADMIN`) μπορούν να κατεβάσουν ένα καθαρό JSON αντίγραφο κλινικών δεδομένων από **Ρυθμίσεις Ιατρείου → Αντίγραφα Ασφαλείας (Backup) → Εξαγωγή Δεδομένων (JSON Backup)** (endpoint `GET /api/admin/export`). Η εξαγωγή περιλαμβάνει πελάτες, ασθενείς, ραντεβού, ιατρικό ιστορικό, alerts, εμβολιασμούς, αποθήκη και παραστατικά — **χωρίς** `password_hash`, `refresh_tokens` ή κρυπτογραφημένα SMTP/OIDC secrets.

---

## Monitoring & Healthchecks

- `GET /api/health` — Liveness probe (επιστρέφει `200 OK` με JSON status).
- `GET /api/ready` — Readiness probe (ελέγχει συνδεσιμότητα με τη βάση δεδομένων PostgreSQL).

Κατάλληλα για ενσωμάτωση με Uptime Kuma, Docker healthchecks, ή Kubernetes probes.

---

## Τοπική Ανάπτυξη & Έλεγχοι (Tests)

### Backend (Go 1.25)
```bash
cd backend-go
go vet ./...
go test -v ./...
```

### Frontend (React 19 + Vitest)
```bash
cd frontend
npm install
npm test
npm run lint
npm run build
```

---

## Άδεια Χρήσης (License)

Το VetCloud διανέμεται υπό την άδεια **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)**. Δείτε το αρχείο [LICENSE](LICENSE) για το πλήρες κείμενο της άδειας.
