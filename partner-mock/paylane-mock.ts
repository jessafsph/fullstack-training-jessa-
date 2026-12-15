// Local stand-in for the PayLane payment partner. Contract: docs/day05-paylane-brief.md
//
//   npm run partner:mock                  -> mode "ok" on http://localhost:4100
//   npm run partner:mock -- --mode=slow   -> other modes: ok | slow | flaky | lost-response | v2 | down | decline-once
//
// While it runs:  GET /__stats   POST /__mode {"mode":"flaky"}   POST /__reset
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export type MockMode = 'ok' | 'slow' | 'flaky' | 'lost-response' | 'v2' | 'down' | 'decline-once';
const MODES: MockMode[] = ['ok', 'slow', 'flaky', 'lost-response', 'v2', 'down', 'decline-once'];

interface Charge {
  id: string;
  reference: string;
  amount_cents: number;
  status: 'succeeded' | 'declined';
}

export interface PaylaneMock {
  url: string;
  setMode(mode: MockMode): void;
  stats(): { requests: number; chargesCreated: number; chargesByReference: Record<string, number> };
  reset(): void;
  close(): Promise<void>;
}

export async function startPaylaneMock(opts: { port?: number; mode?: MockMode; slowMs?: number } = {}): Promise<PaylaneMock> {
  let mode: MockMode = opts.mode ?? 'ok';
  const slowMs = opts.slowMs ?? 4000;
  let seq = 0;
  let requests = 0;
  const charges: Charge[] = [];
  const byIdempotencyKey = new Map<string, Charge>();
  const attemptsByReference = new Map<string, number>();

  const send = (res: http.ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const raw = Buffer.concat(chunks).toString('utf8');
    const url = new URL(req.url ?? '/', 'http://localhost');

    if (url.pathname === '/__stats') return send(res, 200, statsNow());
    if (url.pathname === '/__reset') {
      resetAll();
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/__mode' && req.method === 'POST') {
      const m = safeJson(raw)?.mode;
      if (!MODES.includes(m)) return send(res, 400, { error: `mode must be one of ${MODES.join(', ')}` });
      mode = m;
      return send(res, 200, { mode });
    }
    if (url.pathname !== '/charges' || req.method !== 'POST') return send(res, 404, { error: 'not found' });

    requests++;
    if (!String(req.headers.authorization ?? '').startsWith('Bearer ') || req.headers.authorization === 'Bearer ') {
      return send(res, 401, { error: 'missing or invalid API key' });
    }
    const body = safeJson(raw);
    if (!body || typeof body.reference !== 'string' || !Number.isInteger(body.amount_cents) || body.amount_cents <= 0) {
      return send(res, 400, { error: 'reference (string) and amount_cents (positive integer) are required' });
    }
    const reference: string = body.reference;
    const attempt = (attemptsByReference.get(reference) ?? 0) + 1;
    attemptsByReference.set(reference, attempt);

    if (mode === 'down') return send(res, 500, { error: 'internal error' });
    if (mode === 'flaky' && attempt === 1) {
      await wait(50);
      return send(res, 503, { error: 'temporarily unavailable, try again' });
    }
    await wait(mode === 'slow' ? slowMs : 120);

    const key = req.headers['idempotency-key'];
    let charge = typeof key === 'string' ? byIdempotencyKey.get(key) : undefined;
    const replay = Boolean(charge);
    if (!charge) {
      seq++;
      charge = {
        id: `ch_${String(seq).padStart(6, '0')}`,
        reference,
        amount_cents: body.amount_cents,
        status:
          body.amount_cents > 500000 || (mode === 'decline-once' && !charges.some((c) => c.reference === reference))
            ? 'declined'
            : 'succeeded',
      };
      charges.push(charge);
      if (typeof key === 'string') byIdempotencyKey.set(key, charge);
    }

    if (mode === 'lost-response' && !replay) {
      // The charge was created, but the response never reaches the caller.
      req.socket.destroy();
      return;
    }
    if (mode === 'v2') {
      return send(res, replay ? 200 : 201, {
        charge_id: charge.id,
        state: charge.status.toUpperCase(),
        amount: (charge.amount_cents / 100).toFixed(2),
        reference: charge.reference,
      });
    }
    return send(res, replay ? 200 : 201, charge);
  });

  function statsNow() {
    const chargesByReference: Record<string, number> = {};
    for (const c of charges) chargesByReference[c.reference] = (chargesByReference[c.reference] ?? 0) + 1;
    return { mode, requests, chargesCreated: charges.length, chargesByReference };
  }
  function resetAll() {
    seq = 0;
    requests = 0;
    charges.length = 0;
    byIdempotencyKey.clear();
    attemptsByReference.clear();
  }

  await new Promise<void>((resolve) => server.listen(opts.port ?? 0, resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : opts.port;
  return {
    url: `http://localhost:${port}`,
    setMode: (m) => {
      mode = m;
    },
    stats: () => {
      const { requests: r, chargesCreated, chargesByReference } = statsNow();
      return { requests: r, chargesCreated, chargesByReference };
    },
    reset: resetAll,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

function safeJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = process.argv.find((a) => a.startsWith('--mode='))?.split('=')[1] ?? process.env.PAYLANE_MODE ?? 'ok';
  if (!MODES.includes(arg as MockMode)) {
    console.error(`Unknown mode "${arg}". Use one of: ${MODES.join(', ')}`);
    process.exit(1);
  }
  const port = Number(process.env.PAYLANE_MOCK_PORT ?? 4100);
  const mock = await startPaylaneMock({ port, mode: arg as MockMode });
  console.log(`PayLane mock (${arg}) on ${mock.url}. Stats: ${mock.url}/__stats`);
}
