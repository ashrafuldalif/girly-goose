-- 0006: payments, refunds, shipments, returns
PRAGMA foreign_keys = ON;

CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('cod','bkash','nagad','rocket','card')),
  amount INTEGER NOT NULL,                -- paisa
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
    ('pending','pending_verification','verified','failed','refunded')),
  transaction_id TEXT,                    -- customer-entered txn id (bkash/nagad/rocket) or gateway id
  sender_number TEXT,
  gateway_reference TEXT,                 -- server-side gateway verification reference
  verified_at TEXT,
  verified_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX idx_payments_txn ON payments(method, transaction_id) WHERE transaction_id IS NOT NULL;

CREATE TABLE refunds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payment_id INTEGER REFERENCES payments(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded','processed')),
  processed_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  courier_name TEXT NOT NULL,             -- Pathao | Steadfast | RedX | Sundarban | In-house
  tracking_number TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN
    ('created','picked_up','in_transit','delivered','failed','returned')),
  cod_collected INTEGER NOT NULL DEFAULT 0,   -- 1 when courier collected cash on delivery
  cod_amount INTEGER,
  delivery_fee INTEGER,
  shipped_at TEXT,
  delivered_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  detail TEXT,
  refund_method TEXT,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN
    ('requested','approved','rejected','received','refunded')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
