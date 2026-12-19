-- 000005_enhanced_core.up.sql
-- Enhanced core columns for VetCare GR parity (TICKET-08)

ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS passport_number VARCHAR(50);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS specialty VARCHAR(100),
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

ALTER TABLE medical_records
  ADD COLUMN IF NOT EXISTS assessment TEXT,
  ADD COLUMN IF NOT EXISTS plan TEXT;
