# Day 6: What to test first, then unit tests

## Part 1: Risk list (`docs/testing/risk-list.md`)

List what could go wrong in "book a campsite and pay for it" (Days 4–5 code). For each risk: what happens to the member or to TrailStay, how likely it is, and how bad. Rank them. Then mark which ones you will cover with unit tests, which with integration tests (Day 7), which with neither, and **which risks you accept for now and who should agree to that**.

## Part 2: Unit tests (Vitest)

Unit tests check one small piece of logic with no database and no network. Write them in `tests/unit/`:

- the booking rules: nights calculation, price, and the Zod schema (valid input, each invalid case, boundary values such as 1 and 14 nights, 15 nights, today, yesterday, `2027-02-29`)
- the retry helper from Day 5: it stops after the last attempt, never retries a non-retryable error, and waits longer each time. Use fake timers (`vi.useFakeTimers()`) and make the random jitter injectable so the test is deterministic; a test must not really wait seconds.

If you find logic you can't test without starting the server, move it into a plain function first. That refactor is part of today's work.

Run `npm run test:coverage` and note the coverage of the files you tested.
