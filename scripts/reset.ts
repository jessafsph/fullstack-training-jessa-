// Deletes the local PGlite database folder, then migrates and seeds again.
import { rm } from 'node:fs/promises';
import { loadConfig } from '../src/config.js';

const config = loadConfig();
if (config.databaseUrl) {
  console.error('db:reset only resets the local PGlite folder. Unset DATABASE_URL first.');
  process.exit(1);
}
await rm(config.pgDataDir, { recursive: true, force: true });
console.log(`Deleted ${config.pgDataDir}. Now run: npm run db:seed`);
