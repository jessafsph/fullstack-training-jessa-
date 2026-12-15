// Run SQL against the local database and print the result.
//   npm run db:sql -- "SELECT count(*) FROM bookings"
//   npm run db:sql -- "EXPLAIN ANALYZE SELECT * FROM bookings WHERE member_id = 42"
//   npm run db:sql -- --file sql/day02-queries.sql
import { readFile } from 'node:fs/promises';
import { loadConfig } from '../src/config.js';
import { createDb } from '../src/db.js';

const args = process.argv.slice(2);
const fileIdx = args.indexOf('--file');
const text = fileIdx >= 0 ? await readFile(args[fileIdx + 1] ?? '', 'utf8') : args.join(' ');
if (!text.trim()) {
  console.error('Usage: npm run db:sql -- "<SQL>"   or   npm run db:sql -- --file <path.sql>');
  process.exit(1);
}
const config = loadConfig();
const db = await createDb({ url: config.databaseUrl, dataDir: config.pgDataDir });
// Several statements are allowed: they are split on ";" (keep semicolons out of string literals).
const statements = text
  .split(';')
  .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
  .filter(Boolean);
for (const sql of statements) {
  console.log(`\n> ${sql.replace(/\s+/g, ' ').slice(0, 140)}`);
  const t0 = performance.now();
  const { rows } = await db.query(sql);
  const ms = (performance.now() - t0).toFixed(1);
  if (rows.length && 'QUERY PLAN' in (rows[0] as object)) {
    console.log(rows.map((r) => (r as Record<string, string>)['QUERY PLAN']).join('\n'));
  } else {
    console.table(rows.slice(0, 50));
    if (rows.length > 50) console.log(`... ${rows.length} rows (first 50 shown)`);
  }
  console.log(`(${rows.length} rows, ${ms} ms)`);
}
await db.close();
