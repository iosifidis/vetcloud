-- name: ListInventoryItems :many
SELECT * FROM inventory_items
ORDER BY name ASC, id ASC;

-- name: GetInventoryItemByID :one
SELECT * FROM inventory_items WHERE id = $1;

-- name: CreateInventoryItem :one
INSERT INTO inventory_items (
    name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
RETURNING *;

-- name: UpdateInventoryItem :one
UPDATE inventory_items SET
    name = $2,
    category = $3,
    sku = $4,
    unit = $5,
    min_stock_threshold = $6,
    lot_number = $7,
    expiry_date = $8,
    unit_price = $9,
    notes = $10,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: UpdateInventoryItemQuantity :one
UPDATE inventory_items SET
    quantity = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING *;

-- name: DeleteInventoryItem :exec
DELETE FROM inventory_items WHERE id = $1;

-- name: CreateStockMovement :one
INSERT INTO stock_movements (item_id, movement_type, quantity_delta, reason, user_id)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: ListStockMovementsByItem :many
SELECT
    sm.*,
    COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username, '')::TEXT AS user_name
FROM stock_movements sm
LEFT JOIN users u ON sm.user_id = u.id
WHERE sm.item_id = $1
ORDER BY sm.created_at DESC
LIMIT 50;
