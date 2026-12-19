-- 000006_vaccinations.down.sql

DROP INDEX IF EXISTS idx_vaccinations_next_due;
DROP INDEX IF EXISTS idx_vaccinations_patient_due;
DROP TABLE IF EXISTS vaccinations;
