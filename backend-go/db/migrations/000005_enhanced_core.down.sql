-- 000005_enhanced_core.down.sql

ALTER TABLE medical_records
  DROP COLUMN IF EXISTS plan,
  DROP COLUMN IF EXISTS assessment;

ALTER TABLE users
  DROP COLUMN IF EXISTS avatar_url,
  DROP COLUMN IF EXISTS specialty;

ALTER TABLE patients
  DROP COLUMN IF EXISTS passport_number;
