# Day 5: Paying through PayLane without double charges

`POST /bookings/:id/pay` charges a booking through PayLane, our payment partner (`src/partners/paylane.ts`). The client was written in a hurry. In production PayLane is sometimes slow, sometimes returns 503, and last month it changed its response format without warning.

## PayLane API (v1 contract)

```http
POST {PAYLANE_URL}/charges
Authorization: Bearer <PAYLANE_API_KEY>
Content-Type: application/json
Idempotency-Key: <optional, any unique string>

{ "reference": "booking-123", "amount_cents": 5000 }
```

- `201` `{ "id": "ch_000001", "reference": "booking-123", "amount_cents": 5000, "status": "succeeded" | "declined" }`
- If the same `Idempotency-Key` is sent again, PayLane returns the **same** charge with `200` and does not charge again.
- `400` bad body, `401` bad key, `5xx` PayLane problem. PayLane guarantees nothing about timing.

## The mock and its modes

`npm run partner:mock -- --mode=<mode>` (port 4100). Switch while it runs: `curl -X POST localhost:4100/__mode -d '{"mode":"slow"}'`. See what PayLane recorded: `GET localhost:4100/__stats` (look at `chargesByReference`).

| Mode | Behavior |
|---|---|
| `ok` | Answers in about 120 ms |
| `slow` | Answers after 4 seconds |
| `flaky` | The first attempt for each reference gets `503`; later attempts work |
| `lost-response` | Creates the charge, then drops the connection before answering |
| `v2` | Answers in a different format: `{ charge_id, state: "SUCCEEDED", amount: "50.00", reference }` |
| `down` | Always `500` |
| `decline-once` | The first charge for each reference is `declined`; later charges for it succeed (a member who fixed their card) |

## What to build

1. Try every mode against the current code and write down what happens to the API response, the `payments` table and PayLane's `chargesByReference` (`docs/day05-failure-table.md`). Which mode takes a member's money without marking the booking paid?
2. Timeout: no PayLane call may take longer than 2 seconds.
3. Retries: retry only failures that can succeed on a second try, at most 3 attempts in total, with exponential backoff and jitter. The whole pay request must finish within **5 seconds** (stop retrying when the next attempt can't finish inside that budget). Explain in the PR which failures you retry and which you don't.
4. Idempotency: a retry is safe only with an `Idempotency-Key`, and the key must identify **one payment attempt**, not the booking and not the HTTP request. Before calling PayLane, create (or reuse) a `payments` row with status `pending` and use its id in the key. Reuse that same row and key for retries and for the member pressing Pay again while it is still pending or unknown. After a definite `declined`, the next Pay creates a new row and a new key. Explain in the PR why a key per booking would stop a member from ever paying after a decline, and why a key per request charges twice.
5. Validate PayLane's response with a schema. An unexpected format must never be saved as a payment; fail with a clear error instead.
6. Map failures to our API: PayLane down or invalid answer → `502`; timeout after the last attempt → `504`; declined → `402`. Problem Details body (reuse your Day 4 helper), no PayLane internals leaked.
7. **Stretch (not needed to pass; core work on Day 9):** replace `console.log` with structured JSON logs (install `pino`). Every request gets a request id that appears in every log line for that request, including each PayLane attempt (attempt number, duration, outcome). Never log the API key or full request bodies.
8. After your change, run every mode again and update the failure table with the new behavior. `lost-response` must end with **one** charge for the booking, and in `decline-once` the member's second Pay must succeed.

Tests for this come on Days 6 and 7, so keep the retry and backoff logic in a small function you can test on its own (for example `src/lib/retry.ts`).

Read first: the "Retry, Timeout, and Circuit Breakers" module of *Node.js Microservices: Resilience and Fault Tolerance* (Pluralsight) and Stripe's *Idempotent requests* page.

## Core and stretch

Every step except the one marked Stretch is the core of today and is what passes the day. Do the core first. If your Day 5 PayLane PR is not open by the end of the day, say so in your EOD email with what is left; the stretch then waits (pick it up on a later day when you have time, or skip it).
