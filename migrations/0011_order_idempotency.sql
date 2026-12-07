-- 0011: order idempotency — protects against duplicate submissions (double-click,
-- network retry). Clients send a unique key per checkout attempt; replays return
-- the original order instead of creating a duplicate.
ALTER TABLE orders ADD COLUMN idempotency_key TEXT;
CREATE UNIQUE INDEX idx_orders_idempotency ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;
