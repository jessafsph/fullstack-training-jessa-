# Day 3: The slow "My bookings" page

Support says the "My bookings" page is slow for heavy users and gets slower as TrailStay grows. The page calls `GET /members/:id/bookings?page=N&pageSize=20` (`src/routes/bookings.ts`). The staff test account, member 42, has more than 3,000 bookings.

1. **Measure first.** Run `npm run perf:bookings` and save the table. Then run `EXPLAIN ANALYZE` on the main query for member 42 (`npm run db:sql -- "EXPLAIN ANALYZE ..."`) and save the plan. Write down what the plan does (scan type, rows read vs. rows returned, sort) and how many SQL queries one request runs.
2. **Fix the cause, not the symptom.** Find every reason the endpoint does more work than it needs to. For each one, change the code or add a migration (`003_...sql`), and say why.
3. **Pagination.** Large `OFFSET` values make PostgreSQL read and throw away rows. Add keyset (cursor) pagination: the response returns a `nextCursor`, and the next request sends `?cursor=...`. Keep `page` working for old clients, or explain in the PR why you dropped it. Make the order fully defined (two bookings can start on the same date).
4. **Validate the inputs** `page`, `pageSize` and `cursor`: what happens today with `pageSize=1000000` or `page=-3`?
5. **Measure again.** Same script, same member, same pages. Put both tables and both plans in `docs/perf/day03.md` with one sentence on what changed and why.
6. Add at least two tests in `tests/member-bookings.test.ts`: the response shape, and that walking all pages with the cursor returns each booking exactly once.

Do not add caching. The point is to make the query itself cheap.
