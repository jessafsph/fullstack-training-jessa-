import { Router } from 'express';
import type { AppDeps } from '../app.js';
import { sendError } from '../lib/problem.js';
import { createCharge } from '../partners/paylane.js';

export function bookingsRouter({ db, config }: AppDeps) {
  const r = Router();

  // GET /members/:id/bookings?page=1&pageSize=20
  // Member's bookings, newest first, with the campsite and park names.
  r.get('/members/:id/bookings', async (req, res) => {
    const memberId = Number(req.params.id);
    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.pageSize ?? 20);
    const offset = (page - 1) * pageSize;

    const { rows } = await db.query<Record<string, unknown>>(
      'SELECT * FROM bookings WHERE member_id = $1 ORDER BY start_date DESC LIMIT $2 OFFSET $3',
      [memberId, pageSize, offset],
    );

    const items = [];
    for (const b of rows) {
      const site = (await db.query<Record<string, unknown>>('SELECT * FROM campsites WHERE id = $1', [b.campsite_id])).rows[0];
      const park = (await db.query<Record<string, unknown>>('SELECT * FROM parks WHERE id = $1', [site?.park_id])).rows[0];
      items.push({
        id: b.id,
        startDate: b.start_date,
        endDate: b.end_date,
        guests: b.guests,
        status: b.status,
        totalCents: b.total_cents,
        campsite: site?.name,
        park: park?.name,
      });
    }
    res.json({ page, pageSize, items });
  });

  // POST /bookings -> Day 4. See docs/day04-booking-spec.md
  r.post('/bookings', async (_req, res) => {
    sendError(res, 501, 'Not implemented yet (Day 4)');
  });

  // POST /bookings/:id/pay -> charges the booking through PayLane. See docs/day05-paylane-brief.md
  r.post('/bookings/:id/pay', async (req, res) => {
    const bookingId = Number(req.params.id);
    const { rows } = await db.query<{ id: number; total_cents: number; status: string }>(
      'SELECT id, total_cents, status FROM bookings WHERE id = $1',
      [bookingId],
    );
    const booking = rows[0];
    if (!booking) return sendError(res, 404, 'Booking not found');

    console.log('paying booking', req.body, booking);
    const charge = await createCharge(config, { bookingId, amountCents: booking.total_cents });

    const payment = (
      await db.query<Record<string, unknown>>(
        `INSERT INTO payments (booking_id, partner_charge_id, amount_cents, status)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [bookingId, charge.chargeId, booking.total_cents, charge.status],
      )
    ).rows[0];
    if (charge.status === 'succeeded') {
      await db.query(`UPDATE bookings SET status = 'paid' WHERE id = $1`, [bookingId]);
    }
    res.status(201).json(payment);
  });

  return r;
}
