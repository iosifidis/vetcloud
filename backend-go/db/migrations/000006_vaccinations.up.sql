-- 000006_vaccinations.up.sql
-- Vaccinations & Preventive Care module (TICKET-09)

CREATE TABLE IF NOT EXISTS vaccinations (
    id              BIGSERIAL    PRIMARY KEY,
    patient_id      BIGINT       NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    vet_id          BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    product_name    VARCHAR(150) NOT NULL,
    category        VARCHAR(30)  NOT NULL DEFAULT 'VACCINE',
    lot_number      VARCHAR(80),
    dose_route      VARCHAR(100),
    administered_at DATE         NOT NULL,
    next_due_at     DATE,
    notes           TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vaccinations_patient_due ON vaccinations(patient_id, next_due_at);
CREATE INDEX IF NOT EXISTS idx_vaccinations_next_due    ON vaccinations(next_due_at);
