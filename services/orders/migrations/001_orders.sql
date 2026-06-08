CREATE TABLE orders (
 id VARCHAR(32) PRIMARY KEY,
 user_id VARCHAR(32) NOT NULL,
 items JSONB NOT NULL,
 total_cents INTEGER NOT NULL CHECK (total_cents>=0),
 status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','declined')),
 idempotency_key VARCHAR(80) NOT NULL,
 request_hash VARCHAR(64) NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 paid_at TIMESTAMPTZ,
 UNIQUE(user_id,idempotency_key)
);
CREATE INDEX orders_user ON orders(user_id,created_at);
CREATE TABLE outbox (
 id VARCHAR(32) PRIMARY KEY,
 payload JSONB NOT NULL,
 published_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX pending_outbox ON outbox(created_at) WHERE published_at IS NULL;
