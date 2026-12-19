// Code generated manually to mirror db/queries/billing.sql.

package db

import (
	"context"

	"github.com/jackc/pgx/v5/pgtype"
)

type Invoice struct {
	ID            int64              `json:"id"`
	InvoiceNumber string             `json:"invoice_number"`
	ClientID      int64              `json:"client_id"`
	PatientID     pgtype.Int8        `json:"patient_id"`
	AppointmentID pgtype.Int8        `json:"appointment_id"`
	DocumentType  string             `json:"document_type"`
	IssueDate     pgtype.Date        `json:"issue_date"`
	Subtotal      float64            `json:"subtotal"`
	VatRate       float64            `json:"vat_rate"`
	VatAmount     float64            `json:"vat_amount"`
	TotalAmount   float64            `json:"total_amount"`
	Status        string             `json:"status"`
	MydataStatus  string             `json:"mydata_status"`
	MydataMark    pgtype.Text        `json:"mydata_mark"`
	Notes         pgtype.Text        `json:"notes"`
	CreatedAt     pgtype.Timestamptz `json:"created_at"`
	UpdatedAt     pgtype.Timestamptz `json:"updated_at"`
}

type InvoiceItem struct {
	ID          int64   `json:"id"`
	InvoiceID   int64   `json:"invoice_id"`
	Description string  `json:"description"`
	Quantity    float64 `json:"quantity"`
	UnitPrice   float64 `json:"unit_price"`
	LineTotal   float64 `json:"line_total"`
}

type Payment struct {
	ID        int64              `json:"id"`
	InvoiceID int64              `json:"invoice_id"`
	Amount    float64            `json:"amount"`
	Method    string             `json:"method"`
	PaidAt    pgtype.Timestamptz `json:"paid_at"`
	Notes     pgtype.Text        `json:"notes"`
}

type ListInvoicesRow struct {
	Invoice
	ClientName  string      `json:"client_name"`
	ClientAfm   pgtype.Text `json:"client_afm"`
	PatientName string      `json:"patient_name"`
}

type GetInvoiceByIDRow struct {
	Invoice
	ClientName    string      `json:"client_name"`
	ClientAfm     pgtype.Text `json:"client_afm"`
	ClientAddress pgtype.Text `json:"client_address"`
	PatientName   string      `json:"patient_name"`
}

const listInvoices = `-- name: ListInvoices :many
SELECT
    i.id, i.invoice_number, i.client_id, i.patient_id, i.appointment_id, i.document_type, i.issue_date,
    i.subtotal, i.vat_rate, i.vat_amount, i.total_amount, i.status, i.mydata_status, i.mydata_mark, i.notes, i.created_at, i.updated_at,
    (c.first_name || ' ' || c.last_name)::TEXT AS client_name,
    c.afm AS client_afm,
    COALESCE(p.name, '')::TEXT AS patient_name
FROM invoices i
JOIN clients c ON i.client_id = c.id
LEFT JOIN patients p ON i.patient_id = p.id
ORDER BY i.issue_date DESC, i.id DESC
`

func (q *Queries) ListInvoices(ctx context.Context) ([]*ListInvoicesRow, error) {
	rows, err := q.db.Query(ctx, listInvoices)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*ListInvoicesRow{}
	for rows.Next() {
		var i ListInvoicesRow
		if err := rows.Scan(
			&i.ID, &i.InvoiceNumber, &i.ClientID, &i.PatientID, &i.AppointmentID, &i.DocumentType, &i.IssueDate,
			&i.Subtotal, &i.VatRate, &i.VatAmount, &i.TotalAmount, &i.Status, &i.MydataStatus, &i.MydataMark, &i.Notes, &i.CreatedAt, &i.UpdatedAt,
			&i.ClientName, &i.ClientAfm, &i.PatientName,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const getInvoiceByID = `-- name: GetInvoiceByID :one
SELECT
    i.id, i.invoice_number, i.client_id, i.patient_id, i.appointment_id, i.document_type, i.issue_date,
    i.subtotal, i.vat_rate, i.vat_amount, i.total_amount, i.status, i.mydata_status, i.mydata_mark, i.notes, i.created_at, i.updated_at,
    (c.first_name || ' ' || c.last_name)::TEXT AS client_name,
    c.afm AS client_afm,
    c.address AS client_address,
    COALESCE(p.name, '')::TEXT AS patient_name
FROM invoices i
JOIN clients c ON i.client_id = c.id
LEFT JOIN patients p ON i.patient_id = p.id
WHERE i.id = $1
`

func (q *Queries) GetInvoiceByID(ctx context.Context, id int64) (*GetInvoiceByIDRow, error) {
	row := q.db.QueryRow(ctx, getInvoiceByID, id)
	var i GetInvoiceByIDRow
	err := row.Scan(
		&i.ID, &i.InvoiceNumber, &i.ClientID, &i.PatientID, &i.AppointmentID, &i.DocumentType, &i.IssueDate,
		&i.Subtotal, &i.VatRate, &i.VatAmount, &i.TotalAmount, &i.Status, &i.MydataStatus, &i.MydataMark, &i.Notes, &i.CreatedAt, &i.UpdatedAt,
		&i.ClientName, &i.ClientAfm, &i.ClientAddress, &i.PatientName,
	)
	return &i, err
}

const listInvoiceItems = `-- name: ListInvoiceItems :many
SELECT id, invoice_id, description, quantity, unit_price, line_total
FROM invoice_items WHERE invoice_id = $1 ORDER BY id ASC
`

func (q *Queries) ListInvoiceItems(ctx context.Context, invoiceID int64) ([]*InvoiceItem, error) {
	rows, err := q.db.Query(ctx, listInvoiceItems, invoiceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*InvoiceItem{}
	for rows.Next() {
		var i InvoiceItem
		if err := rows.Scan(&i.ID, &i.InvoiceID, &i.Description, &i.Quantity, &i.UnitPrice, &i.LineTotal); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const listInvoicePayments = `-- name: ListInvoicePayments :many
SELECT id, invoice_id, amount, method, paid_at, notes
FROM payments WHERE invoice_id = $1 ORDER BY paid_at DESC, id DESC
`

func (q *Queries) ListInvoicePayments(ctx context.Context, invoiceID int64) ([]*Payment, error) {
	rows, err := q.db.Query(ctx, listInvoicePayments, invoiceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*Payment{}
	for rows.Next() {
		var i Payment
		if err := rows.Scan(&i.ID, &i.InvoiceID, &i.Amount, &i.Method, &i.PaidAt, &i.Notes); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const countInvoicesForPrefix = `-- name: CountInvoicesForPrefix :one
SELECT COUNT(*)::INTEGER FROM invoices WHERE invoice_number LIKE $1 || '%'
`

func (q *Queries) CountInvoicesForPrefix(ctx context.Context, prefix string) (int32, error) {
	var count int32
	err := q.db.QueryRow(ctx, countInvoicesForPrefix, prefix).Scan(&count)
	return count, err
}

type CreateInvoiceParams struct {
	InvoiceNumber string      `json:"invoice_number"`
	ClientID      int64       `json:"client_id"`
	PatientID     pgtype.Int8 `json:"patient_id"`
	AppointmentID pgtype.Int8 `json:"appointment_id"`
	DocumentType  string      `json:"document_type"`
	IssueDate     pgtype.Date `json:"issue_date"`
	Subtotal      float64     `json:"subtotal"`
	VatRate       float64     `json:"vat_rate"`
	VatAmount     float64     `json:"vat_amount"`
	TotalAmount   float64     `json:"total_amount"`
	Status        string      `json:"status"`
	MydataStatus  string      `json:"mydata_status"`
	Notes         pgtype.Text `json:"notes"`
}

const createInvoice = `-- name: CreateInvoice :one
INSERT INTO invoices (
    invoice_number, client_id, patient_id, appointment_id, document_type, issue_date,
    subtotal, vat_rate, vat_amount, total_amount, status, mydata_status, notes
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
RETURNING id, invoice_number, client_id, patient_id, appointment_id, document_type, issue_date, subtotal, vat_rate, vat_amount, total_amount, status, mydata_status, mydata_mark, notes, created_at, updated_at
`

func (q *Queries) CreateInvoice(ctx context.Context, arg CreateInvoiceParams) (*Invoice, error) {
	row := q.db.QueryRow(ctx, createInvoice,
		arg.InvoiceNumber, arg.ClientID, arg.PatientID, arg.AppointmentID, arg.DocumentType, arg.IssueDate,
		arg.Subtotal, arg.VatRate, arg.VatAmount, arg.TotalAmount, arg.Status, arg.MydataStatus, arg.Notes,
	)
	var i Invoice
	err := row.Scan(
		&i.ID, &i.InvoiceNumber, &i.ClientID, &i.PatientID, &i.AppointmentID, &i.DocumentType, &i.IssueDate,
		&i.Subtotal, &i.VatRate, &i.VatAmount, &i.TotalAmount, &i.Status, &i.MydataStatus, &i.MydataMark, &i.Notes, &i.CreatedAt, &i.UpdatedAt,
	)
	return &i, err
}

type CreateInvoiceItemParams struct {
	InvoiceID   int64   `json:"invoice_id"`
	Description string  `json:"description"`
	Quantity    float64 `json:"quantity"`
	UnitPrice   float64 `json:"unit_price"`
	LineTotal   float64 `json:"line_total"`
}

const createInvoiceItem = `-- name: CreateInvoiceItem :one
INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, invoice_id, description, quantity, unit_price, line_total
`

func (q *Queries) CreateInvoiceItem(ctx context.Context, arg CreateInvoiceItemParams) (*InvoiceItem, error) {
	row := q.db.QueryRow(ctx, createInvoiceItem, arg.InvoiceID, arg.Description, arg.Quantity, arg.UnitPrice, arg.LineTotal)
	var i InvoiceItem
	err := row.Scan(&i.ID, &i.InvoiceID, &i.Description, &i.Quantity, &i.UnitPrice, &i.LineTotal)
	return &i, err
}

type CreatePaymentParams struct {
	InvoiceID int64       `json:"invoice_id"`
	Amount    float64     `json:"amount"`
	Method    string      `json:"method"`
	Notes     pgtype.Text `json:"notes"`
}

const createPayment = `-- name: CreatePayment :one
INSERT INTO payments (invoice_id, amount, method, notes)
VALUES ($1, $2, $3, $4)
RETURNING id, invoice_id, amount, method, paid_at, notes
`

func (q *Queries) CreatePayment(ctx context.Context, arg CreatePaymentParams) (*Payment, error) {
	row := q.db.QueryRow(ctx, createPayment, arg.InvoiceID, arg.Amount, arg.Method, arg.Notes)
	var i Payment
	err := row.Scan(&i.ID, &i.InvoiceID, &i.Amount, &i.Method, &i.PaidAt, &i.Notes)
	return &i, err
}

const sumPaymentsForInvoice = `-- name: SumPaymentsForInvoice :one
SELECT COALESCE(SUM(amount), 0)::NUMERIC(10,2) FROM payments WHERE invoice_id = $1
`

func (q *Queries) SumPaymentsForInvoice(ctx context.Context, invoiceID int64) (float64, error) {
	var total float64
	err := q.db.QueryRow(ctx, sumPaymentsForInvoice, invoiceID).Scan(&total)
	return total, err
}

const updateInvoiceStatus = `-- name: UpdateInvoiceStatus :one
UPDATE invoices SET status = $2, updated_at = NOW() WHERE id = $1
RETURNING id, invoice_number, client_id, patient_id, appointment_id, document_type, issue_date, subtotal, vat_rate, vat_amount, total_amount, status, mydata_status, mydata_mark, notes, created_at, updated_at
`

func (q *Queries) UpdateInvoiceStatus(ctx context.Context, id int64, status string) (*Invoice, error) {
	row := q.db.QueryRow(ctx, updateInvoiceStatus, id, status)
	var i Invoice
	err := row.Scan(
		&i.ID, &i.InvoiceNumber, &i.ClientID, &i.PatientID, &i.AppointmentID, &i.DocumentType, &i.IssueDate,
		&i.Subtotal, &i.VatRate, &i.VatAmount, &i.TotalAmount, &i.Status, &i.MydataStatus, &i.MydataMark, &i.Notes, &i.CreatedAt, &i.UpdatedAt,
	)
	return &i, err
}

const markInvoiceMyDataReady = `-- name: MarkInvoiceMyDataReady :one
UPDATE invoices SET mydata_status = 'READY', updated_at = NOW() WHERE id = $1
RETURNING id, invoice_number, client_id, patient_id, appointment_id, document_type, issue_date, subtotal, vat_rate, vat_amount, total_amount, status, mydata_status, mydata_mark, notes, created_at, updated_at
`

func (q *Queries) MarkInvoiceMyDataReady(ctx context.Context, id int64) (*Invoice, error) {
	row := q.db.QueryRow(ctx, markInvoiceMyDataReady, id)
	var i Invoice
	err := row.Scan(
		&i.ID, &i.InvoiceNumber, &i.ClientID, &i.PatientID, &i.AppointmentID, &i.DocumentType, &i.IssueDate,
		&i.Subtotal, &i.VatRate, &i.VatAmount, &i.TotalAmount, &i.Status, &i.MydataStatus, &i.MydataMark, &i.Notes, &i.CreatedAt, &i.UpdatedAt,
	)
	return &i, err
}
