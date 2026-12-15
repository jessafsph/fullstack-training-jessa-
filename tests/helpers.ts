import { createDb, type Db } from '../src/db.js';
import { migrate } from '../src/lib/migrate.js';
import { createApp } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';

/**
 * A fresh in-memory PostgreSQL (PGlite) with all migrations and a small fixture data set.
 * Set TEST_DATABASE_URL to run the same tests against a real PostgreSQL server instead (Day 8, CI).
 * All test files then share that one database, so run them one file at a time:
 *   npx vitest run --no-file-parallelism
 */
export async function createTestContext(overrides: Partial<Config> = {}) {
  const url = process.env.TEST_DATABASE_URL || undefined;
  const db = await createDb({ url, dataDir: 'memory://' });
  if (url) await resetSchema(db);
  await migrate(db);
  await loadFixtures(db);
  const config: Config = { ...loadConfig({}), ...overrides };
  const app = createApp({ db, config });
  return { db, app, config, close: () => db.close() };
}

async function resetSchema(db: Db) {
  await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
}

/** Two parks, four campsites, three members, a few bookings. */
export async function loadFixtures(db: Db) {
  await db.exec(`
    INSERT INTO parks (id, name, region) VALUES (1, 'Mt. Pulag Base', 'Luzon'), (2, 'Osmena Peak', 'Visayas');
    INSERT INTO campsites (id, park_id, name, capacity, nightly_rate_cents) VALUES
      (1, 1, 'Site A', 4, 2500), (2, 1, 'Site B', 2, 1800), (3, 2, 'Ridge 1', 6, 3200), (4, 2, 'Ridge 2', 3, 2000);
    INSERT INTO members (id, email, full_name) VALUES
      (1, 'ana@example.com', 'Ana Reyes'), (2, 'ben@example.com', 'Ben Lim'), (3, 'cara@example.com', 'Cara Uy');
    INSERT INTO bookings (id, member_id, campsite_id, start_date, end_date, guests, status, total_cents) VALUES
      (1, 1, 1, '2027-03-01', '2027-03-03', 2, 'confirmed', 5000),
      (2, 1, 3, '2027-04-10', '2027-04-11', 4, 'confirmed', 3200),
      (3, 2, 2, '2027-03-05', '2027-03-06', 1, 'cancelled', 1800);
    SELECT setval('parks_id_seq', 2); SELECT setval('campsites_id_seq', 4);
    SELECT setval('members_id_seq', 3); SELECT setval('bookings_id_seq', 3);
  `);
}
