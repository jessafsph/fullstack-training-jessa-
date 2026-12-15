import { loadConfig } from '../src/config.js';
import { createDb } from '../src/db.js';
import { migrate } from '../src/lib/migrate.js';

const config = loadConfig();
const db = await createDb({ url: config.databaseUrl, dataDir: config.pgDataDir });
const applied = await migrate(db);
console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Nothing to apply, schema is up to date.');
await db.close();
