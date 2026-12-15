import { Router } from 'express';
import type { AppDeps } from '../app.js';

export function healthRouter(_deps: AppDeps) {
  const r = Router();
  r.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  return r;
}
