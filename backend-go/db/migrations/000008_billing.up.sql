-- 000008_billing.up.sql
-- Billing, Receipts & myDATA Readiness module (TICKET-11)

CREATE TABLE IF NOT EXISTS invoices (
    id             BIGSERIAL     PRIMARY KEY,
    invoice_number VARCHAR(40)   UNIQUE NOT NULL,
    client_id      BIGINT        NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    patient_id     BIGINT        REFERENCES patients(id) ON DELETE SET NULL,
    appointment_id BIGINT        REFERENCES appointments(id) ON DELETE SET NULL,
    document_type  VARCHAR(20)   NOT NULL DEFAULT 'RECEIPT',
    issue_date     DATE          NOT NULL DEFAULT CURRENT_DATE,
    subtotal       NUMERIC(10,2) NOT NULL DEFAULT 0,
    vat_rate       NUMERIC(5,2)  NOT NULL DEFAULT 24.00,
    vat_amount     NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_amount   NUMERIC(10,2) NOT NULL DEFAULT 0,
    status         VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    mydata_status  VARCHAR(20)   NOT NULL DEFAULT 'NOT_SENT',
    mydata_mark    VARCHAR(60),
    notes          TEXT,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_items (
    id          BIGSERIAL     PRIMARY KEY,
    invoice_id  BIGINT        NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description VARCHAR(200)  NOT NULL,
    quantity    NUMERIC(10,2) NOT NULL DEFAULT 1,
    unit_price  NUMERIC(10,2) NOT NULL DEFAULT 0,
    line_total  NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
    id         BIGSERIAL     PRIMARY KEY,
    invoice_id BIGINT        NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    amount     NUMERIC(10,2) NOT NULL,
    method     VARCHAR(20)   NOT NULL,
    paid_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    notes      TEXT
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
