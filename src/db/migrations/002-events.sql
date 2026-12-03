CREATE TABLE events (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES users(id),
  name varchar(200) NOT NULL CHECK (length(trim(name)) > 0),
  starts_at timestamptz NOT NULL,
  location varchar(300) NOT NULL CHECK (length(trim(location)) > 0),
  capacity integer NOT NULL CHECK (capacity >= 1),
  price_cents integer NOT NULL CHECK (price_cents > 0),
  state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','published','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX events_owner_idx ON events(owner_id);
CREATE INDEX events_public_idx ON events(starts_at, id) WHERE state='published';
