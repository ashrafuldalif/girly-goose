-- 0003: catalog detail — images, variants, inventory, stock movements
PRAGMA foreign_keys = ON;

CREATE TABLE product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,                     -- "Size" | "Color" | "Metal" (attribute name)
  value TEXT NOT NULL,                    -- "52" | "Rose gold"
  price_delta INTEGER NOT NULL DEFAULT 0, -- paisa added to product price
  sku_suffix TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, name, value)
);

CREATE TABLE inventory (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE CASCADE, -- NULL = base product stock
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 3,
  PRIMARY KEY (product_id, variant_id)
);
-- NOTE: SQLite treats NULLs as distinct in PKs; enforce uniqueness in code.

CREATE TABLE stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  quantity_delta INTEGER NOT NULL,        -- + in, - out
  reason TEXT NOT NULL,                   -- restock | sale | adjustment | return | cancellation
  reference TEXT,                         -- order number / admin note
  actor_email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
