// Code generated manually to mirror db/queries/enhanced_core.sql.

package db

import (
	"context"

	"github.com/jackc/pgx/v5/pgtype"
)

const listActiveAlerts = `-- name: ListActiveAlerts :many
SELECT
    pa.id, pa.patient_id, pa.alert_type, pa.description, pa.severity, pa.is_active, pa.created_at,
    p.name AS patient_name, p.species,
    (c.first_name || ' ' || c.last_name)::TEXT AS owner_name
FROM patient_alerts pa
JOIN patients p ON pa.patient_id = p.id
JOIN clients c ON p.client_id = c.id
WHERE pa.is_active = true
ORDER BY
    CASE pa.severity
        WHEN 'CRITICAL' THEN 1
        WHEN 'HIGH' THEN 2
        WHEN 'MEDIUM' THEN 3
        ELSE 4
    END,
    pa.created_at DESC
LIMIT 20
`

type ListActiveAlertsRow struct {
	ID          int64              `json:"id"`
	PatientID   int64              `json:"patient_id"`
	AlertType   string             `json:"alert_type"`
	Description string             `json:"description"`
	Severity    string             `json:"severity"`
	IsActive    pgtype.Bool        `json:"is_active"`
	CreatedAt   pgtype.Timestamptz `json:"created_at"`
	PatientName string             `json:"patient_name"`
	Species     string             `json:"species"`
	OwnerName   string             `json:"owner_name"`
}

func (q *Queries) ListActiveAlerts(ctx context.Context) ([]*ListActiveAlertsRow, error) {
	rows, err := q.db.Query(ctx, listActiveAlerts)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*ListActiveAlertsRow{}
	for rows.Next() {
		var i ListActiveAlertsRow
		if err := rows.Scan(
			&i.ID,
			&i.PatientID,
			&i.AlertType,
			&i.Description,
			&i.Severity,
			&i.IsActive,
			&i.CreatedAt,
			&i.PatientName,
			&i.Species,
			&i.OwnerName,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const listResources = `-- name: ListResources :many
SELECT id, name, type, color_code
FROM resources
ORDER BY name
`

func (q *Queries) ListResources(ctx context.Context) ([]*Resource, error) {
	rows, err := q.db.Query(ctx, listResources)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*Resource{}
	for rows.Next() {
		var i Resource
		if err := rows.Scan(&i.ID, &i.Name, &i.Type, &i.ColorCode); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const searchGlobalClients = `-- name: SearchGlobalClients :many
SELECT id, first_name, last_name, phone, email, afm, is_stray_caretaker
FROM clients
WHERE
    first_name ILIKE '%' || $1 || '%'
    OR last_name ILIKE '%' || $1 || '%'
    OR phone ILIKE '%' || $1 || '%'
    OR afm ILIKE '%' || $1 || '%'
ORDER BY last_name, first_name
LIMIT 10
`

type SearchGlobalClientsRow struct {
	ID               int64       `json:"id"`
	FirstName        string      `json:"first_name"`
	LastName         string      `json:"last_name"`
	Phone            pgtype.Text `json:"phone"`
	Email            string      `json:"email"`
	Afm              pgtype.Text `json:"afm"`
	IsStrayCaretaker pgtype.Bool `json:"is_stray_caretaker"`
}

func (q *Queries) SearchGlobalClients(ctx context.Context, term pgtype.Text) ([]*SearchGlobalClientsRow, error) {
	rows, err := q.db.Query(ctx, searchGlobalClients, term)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*SearchGlobalClientsRow{}
	for rows.Next() {
		var i SearchGlobalClientsRow
		if err := rows.Scan(
			&i.ID,
			&i.FirstName,
			&i.LastName,
			&i.Phone,
			&i.Email,
			&i.Afm,
			&i.IsStrayCaretaker,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const searchGlobalPatients = `-- name: SearchGlobalPatients :many
SELECT p.id, p.name, p.species, p.breed, p.microchip_number, p.passport_number,
       c.first_name AS owner_first_name, c.last_name AS owner_last_name
FROM patients p
JOIN clients c ON p.client_id = c.id
WHERE
    p.name ILIKE '%' || $1 || '%'
    OR p.microchip_number ILIKE '%' || $1 || '%'
    OR p.passport_number ILIKE '%' || $1 || '%'
ORDER BY p.name
LIMIT 10
`

type SearchGlobalPatientsRow struct {
	ID              int64       `json:"id"`
	Name            string      `json:"name"`
	Species         string      `json:"species"`
	Breed           pgtype.Text `json:"breed"`
	MicrochipNumber pgtype.Text `json:"microchip_number"`
	PassportNumber  pgtype.Text `json:"passport_number"`
	OwnerFirstName  string      `json:"owner_first_name"`
	OwnerLastName   string      `json:"owner_last_name"`
}

func (q *Queries) SearchGlobalPatients(ctx context.Context, term pgtype.Text) ([]*SearchGlobalPatientsRow, error) {
	rows, err := q.db.Query(ctx, searchGlobalPatients, term)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*SearchGlobalPatientsRow{}
	for rows.Next() {
		var i SearchGlobalPatientsRow
		if err := rows.Scan(
			&i.ID,
			&i.Name,
			&i.Species,
			&i.Breed,
			&i.MicrochipNumber,
			&i.PassportNumber,
			&i.OwnerFirstName,
			&i.OwnerLastName,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const updateUserPassword = `-- name: UpdateUserPassword :exec
UPDATE users
SET password_hash = $2, updated_at = NOW()
WHERE id = $1
`

func (q *Queries) UpdateUserPassword(ctx context.Context, id int64, passwordHash string) error {
	_, err := q.db.Exec(ctx, updateUserPassword, id, passwordHash)
	return err
}

const updateUserProfileFields = `-- name: UpdateUserProfileFields :exec
UPDATE users SET
    specialty = COALESCE($2, specialty),
    avatar_url = COALESCE($3, avatar_url),
    updated_at = NOW()
WHERE id = $1
`

func (q *Queries) UpdateUserProfileFields(ctx context.Context, id int64, specialty, avatarUrl pgtype.Text) error {
	_, err := q.db.Exec(ctx, updateUserProfileFields, id, specialty, avatarUrl)
	return err
}

const getUserProfileFields = `-- name: GetUserProfileFields :one
SELECT specialty, avatar_url FROM users WHERE id = $1
`

type UserProfileFieldsRow struct {
	Specialty pgtype.Text `json:"specialty"`
	AvatarUrl pgtype.Text `json:"avatar_url"`
}

func (q *Queries) GetUserProfileFields(ctx context.Context, id int64) (*UserProfileFieldsRow, error) {
	row := q.db.QueryRow(ctx, getUserProfileFields, id)
	var i UserProfileFieldsRow
	err := row.Scan(&i.Specialty, &i.AvatarUrl)
	return &i, err
}

const setPatientPassport = `-- name: SetPatientPassport :exec
UPDATE patients SET passport_number = $2, updated_at = NOW() WHERE id = $1
`

func (q *Queries) SetPatientPassport(ctx context.Context, id int64, passportNumber pgtype.Text) error {
	_, err := q.db.Exec(ctx, setPatientPassport, id, passportNumber)
	return err
}

const getPatientPassport = `-- name: GetPatientPassport :one
SELECT passport_number FROM patients WHERE id = $1
`

func (q *Queries) GetPatientPassport(ctx context.Context, id int64) (pgtype.Text, error) {
	row := q.db.QueryRow(ctx, getPatientPassport, id)
	var passport pgtype.Text
	err := row.Scan(&passport)
	return passport, err
}
