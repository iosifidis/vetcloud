# VetCloud — Antigravity IDE Agent Rules

## 1. General Engineering Standards
- Read `docs/ARCHITECTURE.md` and the relevant HTML mockup in `docs/mockups/` before editing any screen or handler.
- Follow the active backend (`backend-go/`). Do NOT modify `backend/` (legacy Java Spring Boot).
- Work strictly **one ticket at a time** from `docs/TICKETS.md`. Do not refactor unrelated modules.
- Never hardcode secrets, API keys, passwords, or `http://localhost:8080` URLs in frontend source files. Always use `import.meta.env.VITE_API_URL` via `src/api/client.js`.

## 2. Local-First & Optional Integrations
- Default behavior must always work out-of-the-box in `SINGLE_TENANT=true` mode without requiring OIDC/Authentik or SMTP to be configured.
- Encrypt SMTP credentials at rest using the existing `backend-go/internal/crypto` AES-256-GCM helper (mirroring `oidc_client_secret`). Never return decrypted secrets in GET responses.

## 3. VetCare GR Design System & Touch-First Rules (MANDATORY)
- **Theme**: Enable Tailwind `darkMode: 'class'`. Use VetCare GR tokens:
  - Light: canvas `#F8FAFC`, card `#FFFFFF`, border `#E2E8F0`, primary `#0F766E`.
  - Dark: canvas `#0B1120`, card `#111827`, border `#334155`, primary `#14B8A6`.
  - Semantic: Sage `#10B981`, Amber `#F59E0B`, Coral Red `#EF4444`.
- **Typography**: `Inter` for UI, `Source Code Pro` with `tabular-nums` for AFM, microchip, dates, and currency.
- **Touch Targets (Tablet/Mobile Primary)**:
  - Every primary button, input, select, tab pill, and list row action MUST have `min-h-[48px]` (absolute minimum `44px`).
  - Icon-only buttons (close, edit, delete) MUST be at least `min-w-[44px] min-h-[44px]`.
  - Minimum gap between adjacent clickable controls: `gap-3` (`12px`).
- **Rounded Aesthetics**:
  - Cards, inputs, primary buttons: `rounded-xl` (`12px`).
  - Status badges, filter chips, tab pills, and floating action buttons: `rounded-full`.
- **Responsive Patterns**:
  - `< 768px` (Mobile): Fixed `64px` bottom tab bar (4 core tabs + menu drawer), card lists instead of wide tables, bottom-sheet modals (`rounded-t-2xl`).
  - `768px–1024px` (Tablet): Collapsible icon-rail sidebar (`72px`/`248px`).
  - `> 1024px` (Desktop): Expanded sidebar + tables/multi-column layouts.

## 4. Mandatory QA Loop After Every Ticket
- **Backend (`backend-go/`)**: Run `go test ./...` and `go vet ./...` after any Go change.
- **Frontend (`frontend/`)**: Run `npm run lint`, `npm run build`, and relevant Vitest/RTL tests (once added in `TICKET-02`).
- Fix all errors until green before reporting ticket completion.
