# Day 8: CI that blocks bad merges, and config that fails fast

## Part 1: The pipeline

Extend `.github/workflows/ci.yml`:

1. Job `checks`: lint, typecheck, unit tests.
2. Job `integration`: starts **PostgreSQL 17 as a service container**, sets `TEST_DATABASE_URL`, and runs the integration tests against it with `npx vitest run --no-file-parallelism` (the code already supports it, see `tests/helpers.ts`; the flag matters because every test file shares the one server). Today you find out whether anything you wrote only works on PGlite.
3. Coverage threshold from Day 7 enforced in CI.
4. In the repo settings, make both jobs **required status checks** on `main`.
5. Prove it works: open a PR that breaks one test on purpose, screenshot the red run and the blocked merge button, then fix it and screenshot the green run.

## Part 2: Config that fails fast

In one of your past projects a deployment broke because a credential was missing, and it took hours to find. Make that impossible here:

- Replace `loadConfig` in `src/config.ts` with a Zod schema for every environment variable (types, required vs. optional, sensible bounds, for example the PayLane timeout between 500 and 10,000 ms).
- On a missing or invalid value the app refuses to start and prints **every** problem in one message, without printing secret values.
- Update `.env.example` and add tests for the config loader.
- Store anything secret in GitHub Actions secrets, never in the workflow file.

## Part 3: Runbook (`docs/deploy/RUNBOOK.md`)

One page someone else could follow to release this API: required environment variables, the order of steps (migrations before or after the new code, and why), how to check the release worked (`/health`), and how to roll back, including what happens if a migration already ran.
