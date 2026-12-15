import { loadConfig } from './config.js';
import { createDb } from './db.js';
import { migrate } from './lib/migrate.js';
import { createApp } from './app.js';

const config = loadConfig();
const db = await createDb({ url: config.databaseUrl, dataDir: config.pgDataDir });
await migrate(db);
const app = createApp({ db, config });

app.listen(config.port, () => {
  console.log(`TrailStay API listening on http://localhost:${config.port}`);
});
