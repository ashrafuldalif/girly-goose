-- 0014: granular permissions (Phase 8) + chat permissions (Phase 6) + popular flag (Phase 11)
PRAGMA foreign_keys = ON;

INSERT INTO permissions (key, label) VALUES
  ('products:create', 'Add Products'),
  ('products:edit', 'Edit Products'),
  ('products:delete', 'Delete Products'),
  ('orders:status', 'Update Order Status'),
  ('customers:view', 'View Customer Information'),
  ('discounts:manage', 'Manage Discounts'),
  ('offers:create', 'Create Special Offers'),
  ('blog:manage', 'Manage Blogs'),
  ('chat:access', 'Access Customer Chat'),
  ('chat:assign', 'Assign Conversations'),
  ('chat:cart', 'Modify Customer Carts'),
  ('chat:checkout', 'Generate Checkout Links'),
  ('reports:view', 'View Reports');

-- default role mappings (the Super Admin can adjust these in Studio → Staff & roles)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'product_manager' AND p.key IN ('products:create','products:edit','products:delete','blog:manage','chat:access');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'order_manager' AND p.key IN ('orders:status','chat:access','offers:create');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'customer_support' AND p.key IN ('customers:view','chat:access','chat:assign','chat:cart','chat:checkout','offers:create');

-- Phase 11: manual popularity override
ALTER TABLE products ADD COLUMN is_popular INTEGER NOT NULL DEFAULT 0;
