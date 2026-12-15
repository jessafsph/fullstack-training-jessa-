import express from 'express';
import type { Config } from './config.js';
import type { Db } from './db.js';
import { healthRouter } from './routes/health.js';
import { campsitesRouter } from './routes/campsites.js';
import { bookingsRouter } from './routes/bookings.js';

export interface AppDeps {
  db: Db;
  config: Config;
}

export function createApp(deps: AppDeps) {
  const app = express();
  app.use(express.json());

  app.use(healthRouter(deps));
  app.use(campsitesRouter(deps));
  app.use(bookingsRouter(deps));

  // Fallback error handler. Express 5 forwards errors thrown in async handlers here.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.log('ERROR', err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  return app;
}
