-- TrailStay initial schema (inherited from the previous team).
CREATE TABLE parks (
  id serial PRIMARY KEY,
  name text NOT NULL,
  region text NOT NULL
);

CREATE TABLE campsites (
  id serial PRIMARY KEY,
  park_id int NOT NULL,
  name text NOT NULL,
  capacity int NOT NULL,
  nightly_rate_cents int NOT NULL
);

CREATE TABLE members (
  id serial PRIMARY KEY,
  email text NOT NULL,
  full_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE bookings (
  id serial PRIMARY KEY,
  member_id int NOT NULL,
  campsite_id int NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  guests int NOT NULL,
  status text NOT NULL DEFAULT 'confirmed',
  total_cents int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payments (
  id serial PRIMARY KEY,
  booking_id int NOT NULL,
  partner_charge_id text,
  amount_cents int NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
