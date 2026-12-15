# Day 7: Integration tests for the booking and payment flow

Integration tests call the real API (Supertest) with a real database (the in-memory one from `tests/helpers.ts`) and a real PayLane mock started inside the test (`startPaylaneMock` from `partner-mock/paylane-mock.ts`, on a random port; pass its `url` as `paylaneUrl` to `createTestContext`).

Cover, at least:

1. Create a booking, pay for it, and check **the database** afterwards (booking status, one payment row), not only the response.
2. Overlapping booking → 409, and no row was inserted. Booking for another member (R10) → 403.
3. Every PayLane mode from Day 5, each in its own test, checking our status code, the `payments` table, and `mock.stats().chargesByReference`. `lost-response` must leave exactly one charge.
4. The timeout test must finish in a few seconds and inside your total budget: make the timeout, backoff and budget configurable so tests can use small values.
5. One test that would have caught the v2 format change.
6. `decline-once`: the first Pay returns 402, the second Pay succeeds with a **new** idempotency key, and the booking ends `paid` with exactly one succeeded payment.
7. The member presses Pay again after a 504 while PayLane is slow (`slow` mode, two requests one after the other): one charge at PayLane, never two.

Make each test independent: it must pass alone (`npx vitest run -t "<name>"`) and in any order. Then set a coverage threshold in `vitest.config.ts` (at least 70% lines on `src/`) so CI fails below it.
