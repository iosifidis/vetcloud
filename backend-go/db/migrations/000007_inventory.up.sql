-- 000007_inventory.up.sql
-- Inventory & Medications module (TICKET-10)

CREATE TABLE IF NOT EXISTS inventory_items (
    id                  BIGSERIAL     PRIMARY KEY,
    name                VARCHAR(150)  NOT NULL,
    category            VARCHAR(40)   NOT NULL DEFAULT 'MEDICATION',
    sku                 VARCHAR(60),
    unit                VARCHAR(30)   NOT NULL DEFAULT 'τεμ.',
    quantity            INT           NOT NULL DEFAULT 0,
    min_stock_threshold INT           NOT NULL DEFAULT 5,
    lot_number          VARCHAR(80),
    expiry_date         DATE,
    unit_price          NUMERIC(10,2) NOT NULL DEFAULT 0,
    notes               TEXT,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_movements (
    id             BIGSERIAL    PRIMARY KEY,
    item_id        BIGINT       NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    movement_type  VARCHAR(20)  NOT NULL,
    quantity_delta INT          NOT NULL,
    reason         VARCHAR(150),
    user_id        BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_inventory_expiry   ON inventory_items(expiry_date);
CREATE INDEX IF NOT EXISTS idx_stock_movements_item ON stock_movements(item_id, created_at DESC);
