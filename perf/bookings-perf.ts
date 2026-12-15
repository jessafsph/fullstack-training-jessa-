// Times GET /members/:id/bookings against your local database and counts the SQL queries per request.
//   npm run perf:bookings
//   npm run perf:bookings -- --member=42 --pages=1,50,150 --pageSize=20
import type { AddressInfo } from 'node:net';
import { loadConfig } from '../src/config.js';
import { createDb } from '../src/db.js';
import { createApp } from '../src/app.js';

const arg = (name: string, fallback: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const member = Number(arg('member', '42'));
const pages = arg('pages', '1,50,150').split(',').map(Number);
const pageSize = Number(arg('pageSize', '20'));
const runs = 5;

const config = loadConfig();
const db = await createDb({ url: config.databaseUrl, dataDir: config.pgDataDir });
const server = createApp({ db, config }).listen(0);
const base = `http://localhost:${(server.address() as AddressInfo).port}`;

const results = [];
for (const page of pages) {
  const url = `${base}/members/${member}/bookings?page=${page}&pageSize=${pageSize}`;
  await fetch(url); // warm-up
  const times: number[] = [];
  let queries = 0;
  let items = 0;
  for (let i = 0; i < runs; i++) {
    const before = db.stats.queries;
    const t0 = performance.now();
    const res = await fetch(url);
    const body = (await res.json()) as { items?: unknown[] };
    times.push(performance.now() - t0);
    queries = db.stats.queries - before;
    items = body.items?.length ?? 0;
  }
  times.sort((a, b) => a - b);
  results.push({
    page,
    items,
    'median ms': Number(times[Math.floor(runs / 2)]!.toFixed(1)),
    'max ms': Number(times[runs - 1]!.toFixed(1)),
    'SQL queries / request': queries,
  });
}
console.log(`GET /members/${member}/bookings, pageSize=${pageSize}, ${runs} runs per page`);
console.table(results);
server.close();
await db.close();
