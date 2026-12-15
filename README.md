# TrailStay API: training repo (Jessa Yosores, Training Plan 1)

TrailStay is a practice back end for booking campsites in Philippine parks: members book a campsite for some nights and pay through a payment partner called PayLane. It is the codebase for your whole plan. Everything here is practice material, not a test.

Stack: Node.js 22+, TypeScript, Express 5, PostgreSQL, Zod, Vitest + Supertest, GitHub Actions.

## Setup (once)

```bash
npm install
npm run db:seed        # creates the local database in ./.pgdata and loads ~253,000 bookings (a few seconds)
npm run dev            # API on http://localhost:3000  (try GET /health and GET /campsites?parkId=1)
npm test               # 5 example tests should pass
```

You don't need to install PostgreSQL. By default the app uses **PGlite**: real PostgreSQL compiled to WebAssembly, running inside Node, so `EXPLAIN ANALYZE`, indexes and transactions behave like a PostgreSQL server. Set `DATABASE_URL` to point at a real server instead (Day 8 does this in CI). Use `npm run db:sql -- "<SQL>"` wherever you would use `psql`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API with reload on save |
| `npm run db:migrate` | Applies new files in `migrations/` (NNN_name.sql, in order) |
| `npm run db:seed` / `npm run db:seed -- --force` | Loads the practice data / wipes and reloads it |
| `npm run db:reset` | Deletes `./.pgdata` (then run `db:seed`) |
| `npm run db:sql -- "SELECT ..."` | Runs SQL and prints rows or the query plan. `--file path.sql` runs a file |
| `npm run perf:bookings` | Times `GET /members/:id/bookings` and counts SQL queries per request |
| `npm run partner:mock -- --mode=ok` | Starts the PayLane stand-in on port 4100 (modes in `docs/day05-paylane-brief.md`) |
| `npm run lint` · `npm run typecheck` · `npm test` | The checks CI runs on every pull request |

## Where things are

```
src/            app code: app.ts, config.ts, db.ts, routes/, partners/, lib/
migrations/     SQL migrations, applied in order
scripts/        seed, migrate, sql, reset
partner-mock/   local PayLane stand-in
perf/           the Day 3 timing script
tests/          Vitest tests (helpers.ts gives every test file a fresh in-memory database)
docs/           the brief for each day
sql/            your SQL work (Day 2)
.github/        CI workflow
```

## Working rules

- `main` is protected: every change goes through a pull request from a branch named `day-NN-short-topic`.
- Each PR description has three parts: **What changed**, **How I checked it** (commands, test names, numbers), **Risk / what is not covered**.
- If yesterday's PR isn't merged yet (review pending or changes requested), branch today's work from yesterday's branch and say so in the PR description. Don't wait.
- CI must be green before merge. If a test fails because the app is wrong, fix the app. Never delete or weaken a test to get a green build.
- Type the code yourself. AI tools are fine for explanations during training days; the recorded windows on Day 1 and Day 10 are closed to AI.
- Never commit `.env`, keys or passwords. `.env.example` lists the variables with safe placeholder values.
