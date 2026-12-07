-- 0005: orders — orders, items (snapshot prices), status history
PRAGMA foreign_keys = ON;

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,      -- RM-YYMMDD-XXXX
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- NULL = guest order
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  full_name TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT,
  address_line TEXT NOT NULL,
  postcode TEXT,
  subtotal INTEGER NOT NULL,              -- paisa, server-computed
  discount_total INTEGER NOT NULL DEFAULT 0,
  shipping_total INTEGER NOT NULL DEFAULT 0,
  tax_total INTEGER NOT NULL DEFAULT 0,
  grand_total INTEGER NOT NULL,
  coupon_code TEXT,
  shipping_method TEXT NOT NULL,          -- zone name, e.g. "Inside Dhaka"
  courier_name TEXT,
  tracking_number TEXT,
  estimated_delivery TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
    ('pending','confirmed','processing','shipped','delivered','completed','cancelled','returned')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN
    ('unpaid','pending_verification','paid','refunded','failed')),
  customer_note TEXT,
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,             -- snapshot: stays accurate if product changes later
  variant_name TEXT,                      -- snapshot e.g. "Size 52"
  sku TEXT NOT NULL,
  image TEXT,
  unit_price INTEGER NOT NULL,            -- snapshot paisa (incl. variant delta, sale price applied)
  quantity INTEGER NOT NULL,
  line_total INTEGER NOT NULL
);

CREATE TABLE order_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  actor_email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
