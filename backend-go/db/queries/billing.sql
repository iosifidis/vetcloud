-- name: ListInvoices :many
SELECT
    i.*,
    (c.first_name || ' ' || c.last_name)::TEXT AS client_name,
    c.afm AS client_afm,
    COALESCE(p.name, '')::TEXT AS patient_name
FROM invoices i
JOIN clients c ON i.client_id = c.id
LEFT JOIN patients p ON i.patient_id = p.id
ORDER BY i.issue_date DESC, i.id DESC;

-- name: GetInvoiceByID :one
SELECT
    i.*,
    (c.first_name || ' ' || c.last_name)::TEXT AS client_name,
    c.afm AS client_afm,
    c.address AS client_address,
    COALESCE(p.name, '')::TEXT AS patient_name
FROM invoices i
JOIN clients c ON i.client_id = c.id
LEFT JOIN patients p ON i.patient_id = p.id
WHERE i.id = $1;

-- name: ListInvoiceItems :many
SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id ASC;

-- name: ListInvoicePayments :many
SELECT * FROM payments WHERE invoice_id = $1 ORDER BY paid_at DESC, id DESC;

-- name: CountInvoicesForPrefix :one
SELECT COUNT(*)::INTEGER FROM invoices WHERE invoice_number LIKE $1 || '%';

-- name: CreateInvoice :one
INSERT INTO invoices (
    invoice_number, client_id, patient_id, appointment_id, document_type, issue_date,
    subtotal, vat_rate, vat_amount, total_amount, status, mydata_status, notes
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
RETURNING *;

-- name: CreateInvoiceItem :one
INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: CreatePayment :one
INSERT INTO payments (invoice_id, amount, method, notes)
VALUES ($1, $2, $3, $4)
RETURNING *;

-- name: SumPaymentsForInvoice :one
SELECT COALESCE(SUM(amount), 0)::NUMERIC(10,2) FROM payments WHERE invoice_id = $1;

-- name: UpdateInvoiceStatus :one
UPDATE invoices SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *;

-- name: MarkInvoiceMyDataReady :one
UPDATE invoices SET mydata_status = 'READY', updated_at = NOW() WHERE id = $1 RETURNING *;
