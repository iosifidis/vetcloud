// Code generated manually to mirror db/queries/inventory.sql.

package db

import (
	"context"

	"github.com/jackc/pgx/v5/pgtype"
)

type InventoryItem struct {
	ID                int64              `json:"id"`
	Name              string             `json:"name"`
	Category          string             `json:"category"`
	Sku               pgtype.Text        `json:"sku"`
	Unit              string             `json:"unit"`
	Quantity          int32              `json:"quantity"`
	MinStockThreshold int32              `json:"min_stock_threshold"`
	LotNumber         pgtype.Text        `json:"lot_number"`
	ExpiryDate        pgtype.Date        `json:"expiry_date"`
	UnitPrice         float64            `json:"unit_price"`
	Notes             pgtype.Text        `json:"notes"`
	CreatedAt         pgtype.Timestamptz `json:"created_at"`
	UpdatedAt         pgtype.Timestamptz `json:"updated_at"`
}

type StockMovement struct {
	ID            int64              `json:"id"`
	ItemID        int64              `json:"item_id"`
	MovementType  string             `json:"movement_type"`
	QuantityDelta int32              `json:"quantity_delta"`
	Reason        pgtype.Text        `json:"reason"`
	UserID        pgtype.Int8        `json:"user_id"`
	CreatedAt     pgtype.Timestamptz `json:"created_at"`
}

type ListStockMovementsByItemRow struct {
	ID            int64              `json:"id"`
	ItemID        int64              `json:"item_id"`
	MovementType  string             `json:"movement_type"`
	QuantityDelta int32              `json:"quantity_delta"`
	Reason        pgtype.Text        `json:"reason"`
	UserID        pgtype.Int8        `json:"user_id"`
	CreatedAt     pgtype.Timestamptz `json:"created_at"`
	UserName      string             `json:"user_name"`
}

const listInventoryItems = `-- name: ListInventoryItems :many
SELECT id, name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes, created_at, updated_at
FROM inventory_items
ORDER BY name ASC, id ASC
`

func (q *Queries) ListInventoryItems(ctx context.Context) ([]*InventoryItem, error) {
	rows, err := q.db.Query(ctx, listInventoryItems)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*InventoryItem{}
	for rows.Next() {
		var i InventoryItem
		if err := rows.Scan(
			&i.ID,
			&i.Name,
			&i.Category,
			&i.Sku,
			&i.Unit,
			&i.Quantity,
			&i.MinStockThreshold,
			&i.LotNumber,
			&i.ExpiryDate,
			&i.UnitPrice,
			&i.Notes,
			&i.CreatedAt,
			&i.UpdatedAt,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}

const getInventoryItemByID = `-- name: GetInventoryItemByID :one
SELECT id, name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes, created_at, updated_at
FROM inventory_items WHERE id = $1
`

func (q *Queries) GetInventoryItemByID(ctx context.Context, id int64) (*InventoryItem, error) {
	row := q.db.QueryRow(ctx, getInventoryItemByID, id)
	var i InventoryItem
	err := row.Scan(
		&i.ID,
		&i.Name,
		&i.Category,
		&i.Sku,
		&i.Unit,
		&i.Quantity,
		&i.MinStockThreshold,
		&i.LotNumber,
		&i.ExpiryDate,
		&i.UnitPrice,
		&i.Notes,
		&i.CreatedAt,
		&i.UpdatedAt,
	)
	return &i, err
}

type CreateInventoryItemParams struct {
	Name              string      `json:"name"`
	Category          string      `json:"category"`
	Sku               pgtype.Text `json:"sku"`
	Unit              string      `json:"unit"`
	Quantity          int32       `json:"quantity"`
	MinStockThreshold int32       `json:"min_stock_threshold"`
	LotNumber         pgtype.Text `json:"lot_number"`
	ExpiryDate        pgtype.Date `json:"expiry_date"`
	UnitPrice         float64     `json:"unit_price"`
	Notes             pgtype.Text `json:"notes"`
}

const createInventoryItem = `-- name: CreateInventoryItem :one
INSERT INTO inventory_items (
    name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
RETURNING id, name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes, created_at, updated_at
`

func (q *Queries) CreateInventoryItem(ctx context.Context, arg CreateInventoryItemParams) (*InventoryItem, error) {
	row := q.db.QueryRow(ctx, createInventoryItem,
		arg.Name,
		arg.Category,
		arg.Sku,
		arg.Unit,
		arg.Quantity,
		arg.MinStockThreshold,
		arg.LotNumber,
		arg.ExpiryDate,
		arg.UnitPrice,
		arg.Notes,
	)
	var i InventoryItem
	err := row.Scan(
		&i.ID,
		&i.Name,
		&i.Category,
		&i.Sku,
		&i.Unit,
		&i.Quantity,
		&i.MinStockThreshold,
		&i.LotNumber,
		&i.ExpiryDate,
		&i.UnitPrice,
		&i.Notes,
		&i.CreatedAt,
		&i.UpdatedAt,
	)
	return &i, err
}

type UpdateInventoryItemParams struct {
	ID                int64       `json:"id"`
	Name              string      `json:"name"`
	Category          string      `json:"category"`
	Sku               pgtype.Text `json:"sku"`
	Unit              string      `json:"unit"`
	MinStockThreshold int32       `json:"min_stock_threshold"`
	LotNumber         pgtype.Text `json:"lot_number"`
	ExpiryDate        pgtype.Date `json:"expiry_date"`
	UnitPrice         float64     `json:"unit_price"`
	Notes             pgtype.Text `json:"notes"`
}

const updateInventoryItem = `-- name: UpdateInventoryItem :one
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
RETURNING id, name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes, created_at, updated_at
`

func (q *Queries) UpdateInventoryItem(ctx context.Context, arg UpdateInventoryItemParams) (*InventoryItem, error) {
	row := q.db.QueryRow(ctx, updateInventoryItem,
		arg.ID,
		arg.Name,
		arg.Category,
		arg.Sku,
		arg.Unit,
		arg.MinStockThreshold,
		arg.LotNumber,
		arg.ExpiryDate,
		arg.UnitPrice,
		arg.Notes,
	)
	var i InventoryItem
	err := row.Scan(
		&i.ID,
		&i.Name,
		&i.Category,
		&i.Sku,
		&i.Unit,
		&i.Quantity,
		&i.MinStockThreshold,
		&i.LotNumber,
		&i.ExpiryDate,
		&i.UnitPrice,
		&i.Notes,
		&i.CreatedAt,
		&i.UpdatedAt,
	)
	return &i, err
}

const updateInventoryItemQuantity = `-- name: UpdateInventoryItemQuantity :one
UPDATE inventory_items SET
    quantity = $2,
    updated_at = NOW()
WHERE id = $1
RETURNING id, name, category, sku, unit, quantity, min_stock_threshold, lot_number, expiry_date, unit_price, notes, created_at, updated_at
`

func (q *Queries) UpdateInventoryItemQuantity(ctx context.Context, id int64, quantity int32) (*InventoryItem, error) {
	row := q.db.QueryRow(ctx, updateInventoryItemQuantity, id, quantity)
	var i InventoryItem
	err := row.Scan(
		&i.ID,
		&i.Name,
		&i.Category,
		&i.Sku,
		&i.Unit,
		&i.Quantity,
		&i.MinStockThreshold,
		&i.LotNumber,
		&i.ExpiryDate,
		&i.UnitPrice,
		&i.Notes,
		&i.CreatedAt,
		&i.UpdatedAt,
	)
	return &i, err
}

const deleteInventoryItem = `-- name: DeleteInventoryItem :exec
DELETE FROM inventory_items WHERE id = $1
`

func (q *Queries) DeleteInventoryItem(ctx context.Context, id int64) error {
	_, err := q.db.Exec(ctx, deleteInventoryItem, id)
	return err
}

type CreateStockMovementParams struct {
	ItemID        int64       `json:"item_id"`
	MovementType  string      `json:"movement_type"`
	QuantityDelta int32       `json:"quantity_delta"`
	Reason        pgtype.Text `json:"reason"`
	UserID        pgtype.Int8 `json:"user_id"`
}

const createStockMovement = `-- name: CreateStockMovement :one
INSERT INTO stock_movements (item_id, movement_type, quantity_delta, reason, user_id)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, item_id, movement_type, quantity_delta, reason, user_id, created_at
`

func (q *Queries) CreateStockMovement(ctx context.Context, arg CreateStockMovementParams) (*StockMovement, error) {
	row := q.db.QueryRow(ctx, createStockMovement,
		arg.ItemID,
		arg.MovementType,
		arg.QuantityDelta,
		arg.Reason,
		arg.UserID,
	)
	var i StockMovement
	err := row.Scan(
		&i.ID,
		&i.ItemID,
		&i.MovementType,
		&i.QuantityDelta,
		&i.Reason,
		&i.UserID,
		&i.CreatedAt,
	)
	return &i, err
}

const listStockMovementsByItem = `-- name: ListStockMovementsByItem :many
SELECT
    sm.id, sm.item_id, sm.movement_type, sm.quantity_delta, sm.reason, sm.user_id, sm.created_at,
    COALESCE(NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''), u.username, '')::TEXT AS user_name
FROM stock_movements sm
LEFT JOIN users u ON sm.user_id = u.id
WHERE sm.item_id = $1
ORDER BY sm.created_at DESC
LIMIT 50
`

func (q *Queries) ListStockMovementsByItem(ctx context.Context, itemID int64) ([]*ListStockMovementsByItemRow, error) {
	rows, err := q.db.Query(ctx, listStockMovementsByItem, itemID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []*ListStockMovementsByItemRow{}
	for rows.Next() {
		var i ListStockMovementsByItemRow
		if err := rows.Scan(
			&i.ID,
			&i.ItemID,
			&i.MovementType,
			&i.QuantityDelta,
			&i.Reason,
			&i.UserID,
			&i.CreatedAt,
			&i.UserName,
		); err != nil {
			return nil, err
		}
		items = append(items, &i)
	}
	return items, rows.Err()
}
