import { Router } from 'express';
import type { AppDeps } from '../app.js';
import { sendError } from '../lib/problem.js';

interface CampsiteRow {
  id: number;
  park_id: number;
  name: string;
  capacity: number;
  nightly_rate_cents: number;
}

export function campsitesRouter({ db }: AppDeps) {
  const r = Router();

  // GET /campsites?parkId=3 -> campsites in a park (max 100)
  r.get('/campsites', async (req, res) => {
    const parkId = req.query.parkId === undefined ? undefined : Number(req.query.parkId);
    if (parkId !== undefined && (!Number.isInteger(parkId) || parkId < 1)) {
      return sendError(res, 400, 'parkId must be a positive integer');
    }
    const { rows } = await db.query<CampsiteRow>(
      `SELECT id, park_id, name, capacity, nightly_rate_cents
         FROM campsites
        WHERE ($1::int IS NULL OR park_id = $1)
        ORDER BY id
        LIMIT 100`,
      [parkId ?? null],
    );
    res.json({ items: rows.map(toCampsite) });
  });

  // GET /campsites/:id
  r.get('/campsites/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return sendError(res, 400, 'id must be a positive integer');
    const { rows } = await db.query<CampsiteRow>(
      'SELECT id, park_id, name, capacity, nightly_rate_cents FROM campsites WHERE id = $1',
      [id],
    );
    const row = rows[0];
    if (!row) return sendError(res, 404, 'Campsite not found');
    res.json(toCampsite(row));
  });

  return r;
}

function toCampsite(row: CampsiteRow) {
  return {
    id: row.id,
    parkId: row.park_id,
    name: row.name,
    capacity: row.capacity,
    nightlyRateCents: row.nightly_rate_cents,
  };
}
