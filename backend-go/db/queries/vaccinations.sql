-- name: ListVaccinations :many
SELECT
    v.*,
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
ORDER BY v.next_due_at ASC NULLS LAST, v.administered_at DESC;

-- name: ListVaccinationsByPatient :many
SELECT
    v.*,
    COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username, '')::TEXT AS vet_name
FROM vaccinations v
LEFT JOIN users u ON v.vet_id = u.id
WHERE v.patient_id = $1
ORDER BY v.administered_at DESC, v.id DESC;

-- name: CreateVaccination :one
INSERT INTO vaccinations (
    patient_id, vet_id, product_name, category, lot_number, dose_route, administered_at, next_due_at, notes
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING *;

-- name: UpdateVaccination :one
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
RETURNING *;

-- name: DeleteVaccination :exec
DELETE FROM vaccinations WHERE id = $1;

-- name: GetVaccinationWithOwner :one
SELECT
    v.*,
    p.name AS patient_name,
    (c.first_name || ' ' || c.last_name)::TEXT AS owner_name,
    c.email AS owner_email
FROM vaccinations v
JOIN patients p ON v.patient_id = p.id
JOIN clients c ON p.client_id = c.id
WHERE v.id = $1;
