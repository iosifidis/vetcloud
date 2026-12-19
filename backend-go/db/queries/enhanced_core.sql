-- name: ListActiveAlerts :many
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
LIMIT 20;

-- name: ListResources :many
SELECT id, name, type, color_code
FROM resources
ORDER BY name;

-- name: SearchGlobalClients :many
SELECT id, first_name, last_name, phone, email, afm, is_stray_caretaker
FROM clients
WHERE
    first_name ILIKE '%' || $1 || '%'
    OR last_name ILIKE '%' || $1 || '%'
    OR phone ILIKE '%' || $1 || '%'
    OR afm ILIKE '%' || $1 || '%'
ORDER BY last_name, first_name
LIMIT 10;

-- name: SearchGlobalPatients :many
SELECT p.id, p.name, p.species, p.breed, p.microchip_number, p.passport_number,
       c.first_name AS owner_first_name, c.last_name AS owner_last_name
FROM patients p
JOIN clients c ON p.client_id = c.id
WHERE
    p.name ILIKE '%' || $1 || '%'
    OR p.microchip_number ILIKE '%' || $1 || '%'
    OR p.passport_number ILIKE '%' || $1 || '%'
ORDER BY p.name
LIMIT 10;

-- name: UpdateUserPassword :exec
UPDATE users
SET password_hash = $2, updated_at = NOW()
WHERE id = $1;

-- name: UpdateUserProfileFields :exec
UPDATE users SET
    specialty = COALESCE($2, specialty),
    avatar_url = COALESCE($3, avatar_url),
    updated_at = NOW()
WHERE id = $1;

-- name: GetUserProfileFields :one
SELECT specialty, avatar_url FROM users WHERE id = $1;

-- name: SetPatientPassport :exec
UPDATE patients SET passport_number = $2, updated_at = NOW() WHERE id = $1;

-- name: GetPatientPassport :one
SELECT passport_number FROM patients WHERE id = $1;
