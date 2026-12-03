CREATE TABLE tickets (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES events(id),
  buyer_email varchar(254) NOT NULL,
  participant_id uuid REFERENCES users(id),
  channel text NOT NULL CHECK (channel IN ('web','partner')),
  code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','declined','cancelled','refunded')),
  price_cents integer NOT NULL CHECK (price_cents > 0),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK ((channel='web' AND participant_id IS NOT NULL) OR (channel='partner' AND participant_id IS NULL))
);
CREATE INDEX tickets_event_occupied ON tickets(event_id) WHERE status IN ('pending','confirmed');
CREATE INDEX tickets_participant ON tickets(participant_id,created_at);
CREATE TABLE payment_jobs (
  ticket_id uuid PRIMARY KEY REFERENCES tickets(id),
  due_at timestamptz NOT NULL,
  simulated_result text NOT NULL CHECK (simulated_result IN ('confirmed','declined')),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','processed')),
  processed_at timestamptz,
  CHECK ((state='pending' AND processed_at IS NULL) OR (state='processed' AND processed_at IS NOT NULL))
);
CREATE INDEX payment_jobs_due ON payment_jobs(due_at) WHERE state='pending';
