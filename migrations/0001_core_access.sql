-- 0001: core access — users, roles, permissions, addresses, activity logs
PRAGMA foreign_keys = ON;

CREATE TABLE roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,             -- super_admin | product_manager | order_manager | customer_support
  label TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,              -- e.g. products:manage, orders:manage
  label TEXT NOT NULL
);

CREATE TABLE role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password_hash TEXT NOT NULL,           -- pbkdf2$iterations$salt$hash (Web Crypto PBKDF2-SHA256)
  full_name TEXT NOT NULL,
  role_id INTEGER REFERENCES roles(id),  -- NULL = customer; set for staff/admin accounts
  account_type TEXT NOT NULL DEFAULT 'customer' CHECK (account_type IN ('customer','staff')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','blocked','pending')),
  email_verified_at TEXT,
  email_verify_token TEXT,
  email_verify_sent_at TEXT,
  password_reset_token TEXT,
  password_reset_sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_login_at TEXT
);

CREATE TABLE addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT,                            -- "Home", "Office"
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT,
  address_line TEXT NOT NULL,
  postcode TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,                  -- e.g. product.update, order.status
  entity_type TEXT,
  entity_id TEXT,
  detail TEXT,                           -- JSON
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

INSERT INTO roles (name, label) VALUES
  ('super_admin', 'Super Admin'),
  ('product_manager', 'Product Manager'),
  ('order_manager', 'Order Manager'),
  ('customer_support', 'Customer Support');

INSERT INTO permissions (key, label) VALUES
  ('dashboard:view', 'View dashboard'),
  ('products:manage', 'Manage products'),
  ('categories:manage', 'Manage categories and brands'),
  ('inventory:manage', 'Manage inventory'),
  ('orders:manage', 'Manage orders'),
  ('customers:manage', 'Manage customers'),
  ('promotions:manage', 'Manage coupons and campaigns'),
  ('payments:manage', 'Manage payments and refunds'),
  ('reviews:manage', 'Moderate reviews'),
  ('content:manage', 'Manage website content'),
  ('staff:manage', 'Manage staff accounts'),
  ('settings:manage', 'Manage settings and logs');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = 'super_admin';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = 'product_manager'
  AND p.key IN ('dashboard:view','products:manage','categories:manage','inventory:manage','reviews:manage');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = 'order_manager'
  AND p.key IN ('dashboard:view','orders:manage','payments:manage');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = 'customer_support'
  AND p.key IN ('dashboard:view','customers:manage','reviews:manage','orders:view');
