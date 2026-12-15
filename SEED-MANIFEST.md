# Seed contents: jessa-fullstack-training-seed.zip

Unzip it, then copy the **contents** of `fullstack-training-jessa/` into your empty training repo (hidden `.github/` and `.gitignore` included), commit and push to `main`. Everything here is practice material, not a test.

| Path | What it is | Used on |
|---|---|---|
| `README.md` | Setup, commands, working rules | Day 1, every day |
| `src/`, `migrations/001_init.sql` | TrailStay API (Express 5 + TypeScript + PostgreSQL) | All days |
| `scripts/` | Seed (≈253,000 bookings), migrate, SQL runner, reset | Day 1–3 |
| `tests/` | Test helpers and 5 example tests (Vitest + Supertest) | Day 1, 6, 7 |
| `.github/workflows/ci.yml` | CI scaffold: lint, typecheck, tests on every PR | Day 1, 8 |
| `docs/day02-schema-brief.md` | Constraints and data clean-up | Day 2 |
| `docs/day03-slow-bookings.md`, `perf/` | The slow "My bookings" endpoint and its timing script | Day 3 |
| `docs/day04-booking-spec.md` | POST /bookings rules | Day 4 |
| `docs/day05-paylane-brief.md`, `partner-mock/` | PayLane contract and the local mock with failure modes | Day 5, 7 |
| `docs/day06-testing-brief.md`, `docs/day07-integration-brief.md` | Testing days | Day 6, 7 |
| `docs/day08-ci-brief.md` | CI, config, runbook | Day 8 |
| `docs/day09-incident/` | Production logs and the PayLane charges export | Day 9 |
| `docs/day10-walkthrough.md` | What to present in the cohort walkthrough | Day 10 |
| `sql/`, `scripts/day09/` | Empty folders for your own work | Day 2, 9 |
