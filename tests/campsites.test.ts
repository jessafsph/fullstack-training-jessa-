// Worked examples: integration tests that call the API through supertest against a fresh database.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext } from './helpers.js';

let ctx: Awaited<ReturnType<typeof createTestContext>>;
beforeAll(async () => {
  ctx = await createTestContext();
});
afterAll(async () => {
  await ctx.close();
});

describe('GET /campsites', () => {
  it('lists campsites of one park', async () => {
    const res = await request(ctx.app).get('/campsites?parkId=2');
    expect(res.status).toBe(200);
    expect(res.body.items.map((c: { name: string }) => c.name)).toEqual(['Ridge 1', 'Ridge 2']);
  });

  it('rejects a parkId that is not a positive integer', async () => {
    const res = await request(ctx.app).get('/campsites?parkId=abc');
    expect(res.status).toBe(400);
  });
});

describe('GET /campsites/:id', () => {
  it('returns one campsite in camelCase', async () => {
    const res = await request(ctx.app).get('/campsites/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 1, parkId: 1, name: 'Site A', capacity: 4, nightlyRateCents: 2500 });
  });

  it('returns 404 for an unknown campsite', async () => {
    const res = await request(ctx.app).get('/campsites/999');
    expect(res.status).toBe(404);
  });
});
