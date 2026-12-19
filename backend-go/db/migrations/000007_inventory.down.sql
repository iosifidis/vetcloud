-- 000007_inventory.down.sql

DROP INDEX IF EXISTS idx_stock_movements_item;
DROP INDEX IF EXISTS idx_inventory_expiry;
DROP INDEX IF EXISTS idx_inventory_category;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS inventory_items;
