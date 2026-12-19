---
name: "VetCare GR — Veterinary PIMS Design System"
description: "Modern Medical SaaS design system for a Greek Veterinary Practice Management System, pairing clinical teal clarity with calm alabaster surfaces and high-visibility medical alerts."
---

## Overview

VetCare GR is a Modern Medical SaaS design system built for veterinary clinics in Greece. Inspired by Linear and Stripe, it prioritizes calm clinical clarity, fast scannability, and zero visual clutter so veterinarians and clinic administrators can move smoothly between appointments, patient SOAP records, and client directories on both desktop (1440px) and mobile (390px) viewports.

The visual language pairs an airy Warm Off-White/Alabaster canvas (`#F8FAFC`) with crisp Pure White (`#FFFFFF`) elevated cards and hairline `#E2E8F0` borders. Deep Clinical Teal (`#0F766E`) anchors primary actions and active navigation states, while semantic status hues—Soft Sage Green (`#10B981`), Warm Amber (`#F59E0B`), and Crisp Coral Red (`#EF4444`)—are reserved strictly for clinical meaning.

## Colors

The palette supports both **Light Mode** (default for bright clinical environments) and **Dark Mode** (for low-light, late-shift, and personal preference). Primary actions and active states use Deep Clinical Teal (`#0F766E` in light mode, `#14B8A6` in dark mode). Semantic colors carry strict domain meaning: Soft Sage Green (`#10B981`) for completed visits and healthy indicators, Warm Amber (`#F59E0B`) for stray caretaker ("Φροντιστής Αδέσποτων") badges and schedule warnings, and Crisp Coral Red (`#EF4444` / `#DC2626`) strictly for critical medical alerts such as allergies and aggressive behavior.

- **Primary:** Deep Clinical Teal (`#0F766E` light / `#14B8A6` dark) for primary CTAs, active sidebar items, and focus rings.
- **Secondary / Success:** Soft Sage Green (`#10B981`) for completed appointments, active staff toggles, and healthy status dots.
- **Warning / Stray Caretaker:** Warm Amber (`#F59E0B`) for stray caretaker badges and schedule warnings.
- **Critical Alert / Error:** Crisp Coral Red (`#EF4444`) strictly for medical alerts ("Αλλεργία", "Επιθετικό") and destructive actions.
- **Surfaces:** Warm Alabaster (`#F8FAFC`) / Pure White (`#FFFFFF`) in Light Mode, and Deep Clinical Slate (`#0B1120` / `#111827`) with `#334155` hairline borders in Dark Mode.

```yaml
colors:
  primary: "#0F766E"
  on-primary: "#FFFFFF"
  primary-hover: "#00504A"
  primary-container: "#CCFBF1"
  on-primary-container: "#003733"
  secondary: "#10B981"
  on-secondary: "#002113"
  secondary-container: "#ECFDF5"
  on-secondary-container: "#005236"
  warning: "#F59E0B"
  on-warning: "#2A1700"
  warning-container: "#FEF3C7"
  on-warning-container: "#653E00"
  coral-red: "#EF4444"
  on-coral-red: "#181C1C"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#991B1B"
  surface: "#F8FAFC"
  on-surface: "#0F172A"
  on-surface-variant: "#475569"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F9"
  surface-container: "#E2E8F0"
  outline: "#94A3B8"
  outline-variant: "#E2E8F0"
  dark:
    primary: "#14B8A6"
    on-primary: "#042F2E"
    primary-hover: "#2DD4BF"
    primary-container: "#134E4A"
    on-primary-container: "#CCFBF1"
    secondary-container: "#064E3B"
    on-secondary-container: "#A7F3D0"
    warning-container: "#78350F"
    on-warning-container: "#FDE68A"
    error: "#F87171"
    on-error: "#450A0A"
    error-container: "#7F1D1D"
    on-error-container: "#FECACA"
    surface: "#0B1120"
    on-surface: "#F1F5F9"
    on-surface-variant: "#94A3B8"
    surface-container-lowest: "#111827"
    surface-container-low: "#1E293B"
    surface-container: "#334155"
    outline: "#64748B"
    outline-variant: "#334155"
```

## Typography

VetCare GR uses **Inter** across all headlines, UI labels, and clinical body copy for its crisp geometric proportions, full Greek polytonic/monotonic glyph coverage, and native `tabular-nums` support. **Source Code Pro** is used for microchip numbers, Greek Tax IDs (ΑΦΜ), and system identifiers so digits align cleanly in tables and copy-chips.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Fluid Workspace Grid** with a fixed collapsible left sidebar (`248px` expanded) on desktop (`1440px`) and a sticky top header (`64px`) + bottom tab bar (`64px`) on mobile (`390px`). A strict `4px` base unit (`8px` primary rhythm) governs all spacing.

- **Desktop Shell:** Collapsible left sidebar with primary modules, extensible placeholder slot for future modules, admin settings, and clinician profile pill at the bottom. Main content area uses `24px` outer padding and `24px` grid gaps.
- **Mobile Shell:** Compact sticky header with clinic mark, global search trigger, and "+ Νέο Ραντεβού" action, paired with a fixed bottom navigation bar and slide-over drawer for secondary modules.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on crisp `1px` `#E2E8F0` (`outline-variant`) hairline borders over the `#F8FAFC` alabaster canvas, paired with ultra-subtle ambient shadows (`0 1px 2px rgba(15, 23, 42, 0.04)`) on cards and slightly deeper elevation (`0 8px 24px rgba(15, 23, 42, 0.08)`) on slide-over drawers, dropdowns, and modals. No heavy drop shadows or glassmorphism blurs are used.

## Shapes

Corners are calm, modern, and restrained—never overly pill-like on large containers, while status badges and chips use full pill radii to remain scannable at a glance.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate, matching modern clinical SaaS expectations. Hover and focus transitions settle within `120ms`, while slide-over drawers and modals enter smoothly over `220ms` with a decelerating curve.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

All UI copy is written in natural, professional **Greek** (Ελληνικά) using clear veterinary and administrative terminology.

- **Tone:** Calm, precise, trustworthy, and clinical.
- **Terminology:** Consistent domain terms across all screens: *Ραντεβού* (Appointment), *Ασθενής* (Patient), *Πελάτης / Ιδιοκτήτης* (Client / Owner), *Φροντιστής Αδέσποτων* (Stray Caretaker), *Ιατρικό Ιστορικό (SOAP)*, *ΑΦΜ* (Tax ID), *Microchip*.
- **Actions:** Verb-first or clear action labels: `+ Νέο Ραντεβού`, `+ Προσθήκη Ειδοποίησης`, `Αποθήκευση Εγγραφής`, `Άνοιγμα Καρτέλας`.
- **Numbers & Dates:** Greek date format (`DD/MM/YYYY`), 24-hour time (`09:30`), weights in `kg` with comma or dot decimal (`28,4 kg`), currency in Euro (`€ 1.240,00`), all rendered with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
