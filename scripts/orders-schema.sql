CREATE TABLE IF NOT EXISTS raia_demo_orders (
 reference text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
 fingerprint text NOT NULL, customer jsonb NOT NULL, lines jsonb NOT NULL,
 gross_cents bigint NOT NULL, cost_cents bigint NOT NULL,
 supplier_status text NOT NULL DEFAULT 'in_verifica',
 email_status text NOT NULL DEFAULT 'in_attesa'
);
