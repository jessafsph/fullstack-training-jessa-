// Loads the TrailStay practice data: 20 parks, 300 campsites, 2,000 members, about 253,000 bookings.
// Deterministic: every run produces the same rows. Takes a few seconds.
//   npm run db:seed            (refuses if data already exists)
//   npm run db:seed -- --force (wipes the tables first)
import { loadConfig } from '../src/config.js';
import { createDb } from '../src/db.js';
import { migrate } from '../src/lib/migrate.js';

const config = loadConfig();
const db = await createDb({ url: config.databaseUrl, dataDir: config.pgDataDir });
await migrate(db);

const existing = (await db.query<{ n: number }>('SELECT count(*)::int AS n FROM bookings')).rows[0]?.n ?? 0;
if (existing > 0 && !process.argv.includes('--force')) {
  console.log(`Data already loaded (${existing} bookings). Use npm run db:seed -- --force to reload.`);
  await db.close();
  process.exit(0);
}

const t0 = performance.now();
await db.exec(`
TRUNCATE payments, bookings, members, campsites, parks RESTART IDENTITY;

INSERT INTO parks (name, region)
SELECT 'Park ' || g, (ARRAY['Luzon','Visayas','Mindanao','Palawan'])[1 + (g % 4)]
FROM generate_series(1, 20) g;

INSERT INTO campsites (park_id, name, capacity, nightly_rate_cents)
SELECT 1 + ((g - 1) % 20), 'Site ' || lpad(g::text, 3, '0'), 2 + (g % 7), 1500 + ((g * 37) % 4000)
FROM generate_series(1, 300) g;

INSERT INTO members (email, full_name, created_at)
SELECT 'member' || g || '@example.com', 'Member ' || g, timestamptz '2023-01-01 00:00+00' + (g || ' hours')::interval
FROM generate_series(1, 2000) g;

-- General bookings
INSERT INTO bookings (member_id, campsite_id, start_date, end_date, guests, status, total_cents, created_at)
SELECT m, c, d, d + n, 1 + (g % (2 + (c % 7))),
       CASE WHEN g % 17 = 0 THEN 'cancelled' ELSE 'confirmed' END,
       n * (1500 + ((c * 37) % 4000)),
       timestamptz '2024-01-01 00:00+00' + (g || ' minutes')::interval
FROM (
  SELECT g,
         (1 + ((g::bigint * 7919) % 2000))::int AS m,
         (1 + ((g::bigint * 104729) % 300))::int AS c,
         date '2024-01-01' + ((g * 31) % 1000)::int AS d,
         1 + (g % 6) AS n
  FROM generate_series(1, 250000) g
) s;

-- Member 42 is the TrailStay staff test account: it holds 3,000 extra bookings.
INSERT INTO bookings (member_id, campsite_id, start_date, end_date, guests, status, total_cents, created_at)
SELECT 42, c, d, d + n, 2, 'confirmed', n * (1500 + ((c * 37) % 4000)),
       timestamptz '2024-06-01 00:00+00' + (g || ' minutes')::interval
FROM (
  SELECT g, 1 + ((g * 53) % 300) AS c, date '2024-03-01' + (g % 700) AS d, 1 + (g % 3) AS n
  FROM generate_series(1, 3000) g
) s;

`);
// Rows imported from the old booking system in 2024. Once your Day 2 constraints exist,
// PostgreSQL rejects them, which is the point: the script then skips them.
try {
  await db.exec(`BEGIN;
INSERT INTO members (email, full_name) VALUES
  ('Ana.Reyes@example.com', 'Ana Reyes'), ('ana.reyes@example.com', 'Ana Reyes'),
  ('JOSE.CRUZ@example.com', 'Jose Cruz'), ('jose.cruz@example.com', 'Jose Cruz'),
  ('lia.santos@example.com', 'Lia Santos'), ('Lia.Santos@Example.com', 'Lia Santos');
INSERT INTO bookings (member_id, campsite_id, start_date, end_date, guests, status, total_cents) VALUES
  (17, 12, '2024-05-10', '2024-05-10', 2, 'confirmed', 0),
  (18, 40, '2024-05-12', '2024-05-11', 2, 'confirmed', 0),
  (19, 41, '2024-06-01', '2024-05-29', 3, 'confirmed', 0),
  (20, 77, '2024-07-04', '2024-07-04', 1, 'confirmed', 0),
  (21, 90, '2024-08-15', '2024-08-14', 2, 'confirmed', 0),
  (22, 91, '2024-09-01', '2024-09-01', 4, 'confirmed', 0),
  (23, 120, '2024-09-20', '2024-09-18', 2, 'confirmed', 0),
  (24, 9999, '2024-10-01', '2024-10-03', 2, 'confirmed', 4000),
  (25, 9999, '2024-10-05', '2024-10-07', 2, 'confirmed', 4000),
  (26, 0, '2024-10-09', '2024-10-10', 1, 'confirmed', 2000),
  (27, 9998, '2024-11-01', '2024-11-02', 2, 'confirmed', 2000),
  (28, 15, '2024-11-03', '2024-11-05', 2, 'CONFIRMED', 6000),
  (29, 16, '2024-11-06', '2024-11-08', 2, 'Confirmed', 6000),
  (30, 17, '2024-11-09', '2024-11-11', 2, 'canceled', 6000),
  (31, 18, '2024-11-12', '2024-11-14', 2, 'CONFIRMED', 6000),
  (32, 19, '2024-11-15', '2024-11-17', 0, 'confirmed', 6000),
  (33, 7, '2024-12-01', '2024-12-03', 5, 'confirmed', 6000),
  (34, 14, '2024-12-04', '2024-12-05', 6, 'confirmed', 3000),
  (35, 21, '2024-12-06', '2024-12-08', 4, 'confirmed', 6000);
COMMIT;`);
} catch (err) {
  await db.exec('ROLLBACK');
  console.log(`Legacy import rows skipped: the database rejected them (${(err as Error).message}).`);
}

const counts = (
  await db.query<{ t: string; n: number }>(`
  SELECT 'parks' t, count(*)::int n FROM parks UNION ALL
  SELECT 'campsites', count(*)::int FROM campsites UNION ALL
  SELECT 'members', count(*)::int FROM members UNION ALL
  SELECT 'bookings', count(*)::int FROM bookings`)
).rows;
console.table(counts);
console.log(`Seeded in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
await db.close();
