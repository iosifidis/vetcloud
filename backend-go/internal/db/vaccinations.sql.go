// Code generated manually to mirror db/queries/vaccinations.sql.

package db

import (
	"context"

	"github.com/jackc/pgx/v5/pgtype"
)

type Vaccination struct {
	ID             int64              `json:"id"`
	PatientID      int64              `json:"patient_id"`
	VetID          pgtype.Int8        `json:"vet_id"`
	ProductName    string             `json:"product_name"`
	Category       string             `json:"category"`
	LotNumber      pgtype.Text        `json:"lot_number"`
	DoseRoute      pgtype.Text        `json:"dose_route"`
	AdministeredAt pgtype.Date        `json:"administered_at"`
	NextDueAt      pgtype.Date        `json:"next_due_at"`
	Notes          pgtype.Text        `json:"notes"`
	CreatedAt      pgtype.Timestamptz `json:"created_at"`
	UpdatedAt      pgtype.Timestamptz `json:"updated_at"`
}

type ListVaccinationsRow struct {
	ID             int64              `json:"id"`
	PatientID      int64              `json:"patient_id"`
	VetID          pgtype.Int8        `json:"vet_id"`
	ProductName    string             `json:"product_name"`
	Category       string             `json:"category"`
	LotNumber      pgtype.Text        `json:"lot_number"`
	DoseRoute      pgtype.Text        `json:"dose_route"`
	AdministeredAt pgtype.Date        `json:"administered_at"`
	NextDueAt      pgtype.Date        `json:"next_due_at"`
	Notes          pgtype.Text        `json:"notes"`
	CreatedAt      pgtype.Timestamptz `json:"created_at"`
	UpdatedAt      pgtype.Timestamptz `json:"updated_at"`
	PatientName    string             `json:"patient_name"`
	Species        string             `json:"species"`
	OwnerName      string             `json:"owner_name"`
	OwnerPhone     pgtype.Text        `json:"owner_phone"`
	OwnerEmail     string             `json:"owner_email"`
	VetName        string             `json:"vet_name"`
}

const listVaccinations = `-- name: ListVaccinations :many
SELECT
    v.id, v.patient_id, v.vet_id, v.product_name, v.category, v.lot_number, v.dose_route, v.administered_at, v.next_due_at, v.notes, v.created_at, v.updated_at,
    p.name AS patient_name,
    p.species,
    (c.first_name || ' ' || c.last_name)::TEXT AS owner_name,
    c.phone AS owner_phone,
    c.email AS owner_email,
    COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username, '')::TEXT AS vet_name
FROM vaccinations v
JOIN patients p ON v.patient_id = p.id
JOIN clients c ON p.client_id = c.id
LEFT JOIN users u ON v.vet_id = u.id
ORDER BY v.next_due_at ASC NULLS LAST, v.administered_at DESC
`

func (q *Queries) ListVaccinations(ctx context.Context) ([]*ListVaccinationsRow, error) {
	rows, err := q.db.Query(ctx, listVaccinations)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*ListVaccinationsRow{}
	for rows.Next() {
		var i ListVaccinationsRow
		if err := rows.Scan(
			&i.ID,
			&i.PatientID,
			&i.VetID,
			&i.ProductName,
			&i.Category,
			&i.LotNumber,
			&i.DoseRoute,
			&i.AdministeredAt,
			&i.NextDueAt,
			&i.Notes,
			&i.CreatedAt,
			&i.UpdatedAt,
			&i.PatientName,
			&i.Species,
			&i.OwnerName,
			&i.OwnerPhone,
			&i.OwnerEmail,
			&i.VetName,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

type ListVaccinationsByPatientRow struct {
	ID             int64              `json:"id"`
	PatientID      int64              `json:"patient_id"`
	VetID          pgtype.Int8        `json:"vet_id"`
	ProductName    string             `json:"product_name"`
	Category       string             `json:"category"`
	LotNumber      pgtype.Text        `json:"lot_number"`
	DoseRoute      pgtype.Text        `json:"dose_route"`
	AdministeredAt pgtype.Date        `json:"administered_at"`
	NextDueAt      pgtype.Date        `json:"next_due_at"`
	Notes          pgtype.Text        `json:"notes"`
	CreatedAt      pgtype.Timestamptz `json:"created_at"`
	UpdatedAt      pgtype.Timestamptz `json:"updated_at"`
	VetName        string             `json:"vet_name"`
}

const listVaccinationsByPatient = `-- name: ListVaccinationsByPatient :many
SELECT
    v.id, v.patient_id, v.vet_id, v.product_name, v.category, v.lot_number, v.dose_route, v.administered_at, v.next_due_at, v.notes, v.created_at, v.updated_at,
    COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username, '')::TEXT AS vet_name
FROM vaccinations v
LEFT JOIN users u ON v.vet_id = u.id
WHERE v.patient_id = $1
ORDER BY v.administered_at DESC, v.id DESC
`

func (q *Queries) ListVaccinationsByPatient(ctx context.Context, patientID int64) ([]*ListVaccinationsByPatientRow, error) {
	rows, err := q.db.Query(ctx, listVaccinationsByPatient, patientID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*ListVaccinationsByPatientRow{}
	for rows.Next() {
		var i ListVaccinationsByPatientRow
		if err := rows.Scan(
			&i.ID,
			&i.PatientID,
			&i.VetID,
			&i.ProductName,
			&i.Category,
			&i.LotNumber,
			&i.DoseRoute,
			&i.AdministeredAt,
			&i.NextDueAt,
			&i.Notes,
			&i.CreatedAt,
			&i.UpdatedAt,
			&i.VetName,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

type CreateVaccinationParams struct {
	PatientID      int64       `json:"patient_id"`
	VetID          pgtype.Int8 `json:"vet_id"`
	ProductName    string      `json:"product_name"`
	Category       string      `json:"category"`
	LotNumber      pgtype.Text `json:"lot_number"`
	DoseRoute      pgtype.Text `json:"dose_route"`
	AdministeredAt pgtype.Date `json:"administered_at"`
	NextDueAt      pgtype.Date `json:"next_due_at"`
	Notes          pgtype.Text `json:"notes"`
}

const createVaccination = `-- name: CreateVaccination :one
INSERT INTO vaccinations (
    patient_id, vet_id, product_name, category, lot_number, dose_route, administered_at, next_due_at, notes
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING id, patient_id, vet_id, product_name, category, lot_number, dose_route, administered_at, next_due_at, notes, created_at, updated_at
`

func (q *Queries) CreateVaccination(ctx context.Context, arg CreateVaccinationParams) (*Vaccination, error) {
	row := q.db.QueryRow(ctx, createVaccination,
		arg.PatientID,
		arg.VetID,
		arg.ProductName,
		arg.Category,
		arg.LotNumber,
		arg.DoseRoute,
		arg.AdministeredAt,
		arg.NextDueAt,
		arg.Notes,
	)
	var i Vaccination
	err := row.Scan(
		&i.ID,
		&i.PatientID,
		&i.VetID,
		&i.ProductName,
		&i.Category,
		&i.LotNumber,
		&i.DoseRoute,
		&i.AdministeredAt,
		&i.NextDueAt,
		&i.Notes,
		&i.CreatedAt,
		&i.UpdatedAt,
	)
	return &i, err
}

type UpdateVaccinationParams struct {
	ID             int64       `json:"id"`
	PatientID      int64       `json:"patient_id"`
	VetID          pgtype.Int8 `json:"vet_id"`
	ProductName    string      `json:"product_name"`
	Category       string      `json:"category"`
	LotNumber      pgtype.Text `json:"lot_number"`
	DoseRoute      pgtype.Text `json:"dose_route"`
	AdministeredAt pgtype.Date `json:"administered_at"`
	NextDueAt      pgtype.Date `json:"next_due_at"`
	Notes          pgtype.Text `json:"notes"`
}

const updateVaccination = `-- name: UpdateVaccination :one
UPDATE vaccinations SET
    patient_id = $2,
    vet_id = $3,
    product_name = $4,
    category = $5,
    lot_number = $6,
    dose_route = $7,
    administered_at = $8,
    next_due_at = $9,
    notes = $10,
    updated_at = NOW()
WHERE id = $1
RETURNING id, patient_id, vet_id, product_name, category, lot_number, dose_route, administered_at, next_due_at, notes, created_at, updated_at
`

func (q *Queries) UpdateVaccination(ctx context.Context, arg UpdateVaccinationParams) (*Vaccination, error) {
	row := q.db.QueryRow(ctx, updateVaccination,
		arg.ID,
		arg.PatientID,
		arg.VetID,
		arg.ProductName,
		arg.Category,
		arg.LotNumber,
		arg.DoseRoute,
		arg.AdministeredAt,
		arg.NextDueAt,
		arg.Notes,
	)
	var i Vaccination
	err := row.Scan(
		&i.ID,
		&i.PatientID,
		&i.VetID,
		&i.ProductName,
		&i.Category,
		&i.LotNumber,
		&i.DoseRoute,
		&i.AdministeredAt,
		&i.NextDueAt,
		&i.Notes,
		&i.CreatedAt,
		&i.UpdatedAt,
	)
	return &i, err
}

const deleteVaccination = `-- name: DeleteVaccination :exec
DELETE FROM vaccinations WHERE id = $1
`

func (q *Queries) DeleteVaccination(ctx context.Context, id int64) error {
	_, err := q.db.Exec(ctx, deleteVaccination, id)
	return err
}

type GetVaccinationWithOwnerRow struct {
	ID             int64              `json:"id"`
	PatientID      int64              `json:"patient_id"`
	VetID          pgtype.Int8        `json:"vet_id"`
	ProductName    string             `json:"product_name"`
	Category       string             `json:"category"`
	LotNumber      pgtype.Text        `json:"lot_number"`
	DoseRoute      pgtype.Text        `json:"dose_route"`
	AdministeredAt pgtype.Date        `json:"administered_at"`
	NextDueAt      pgtype.Date        `json:"next_due_at"`
	Notes          pgtype.Text        `json:"notes"`
	CreatedAt      pgtype.Timestamptz `json:"created_at"`
	UpdatedAt      pgtype.Timestamptz `json:"updated_at"`
	PatientName    string             `json:"patient_name"`
	OwnerName      string             `json:"owner_name"`
	OwnerEmail     string             `json:"owner_email"`
}

const getVaccinationWithOwner = `-- name: GetVaccinationWithOwner :one
SELECT
    v.id, v.patient_id, v.vet_id, v.product_name, v.category, v.lot_number, v.dose_route, v.administered_at, v.next_due_at, v.notes, v.created_at, v.updated_at,
    p.name AS patient_name,
    (c.first_name || ' ' || c.last_name)::TEXT AS owner_name,
    c.email AS owner_email
FROM vaccinations v
JOIN patients p ON v.patient_id = p.id
JOIN clients c ON p.client_id = c.id
WHERE v.id = $1
`

func (q *Queries) GetVaccinationWithOwner(ctx context.Context, id int64) (*GetVaccinationWithOwnerRow, error) {
	row := q.db.QueryRow(ctx, getVaccinationWithOwner, id)
	var i GetVaccinationWithOwnerRow
	err := row.Scan(
		&i.ID, &i.PatientID, &i.VetID, &i.ProductName, &i.Category, &i.LotNumber, &i.DoseRoute,
		&i.AdministeredAt, &i.NextDueAt, &i.Notes, &i.CreatedAt, &i.UpdatedAt,
		&i.PatientName, &i.OwnerName, &i.OwnerEmail,
	)
	return &i, err
}
