# Day 9: Production incident, Tuesday 2027-01-19

It is 15:30 PH time. Since early afternoon members have been messaging support: "I paid but my booking still says unpaid" and "I got charged twice". Release v1.4.0 went out today. The PM, who is not technical, asks you to find out what is going on.

You have two exports (times in UTC, PH time = UTC + 8):

- `app-logs.jsonl`: TrailStay API logs for 13:00–15:30 PH, one JSON object per line.
- `paylane-charges-export.csv`: every charge PayLane created in the same window, from the PayLane dashboard.

You don't need any tool beyond what you have: a short TypeScript or Node script, `jq`, or a spreadsheet all work. Keep whatever script you use in `scripts/day09/`, because someone will ask how you got your numbers.

## What to hand in (`docs/day09-incident/findings.md`)

1. **Timeline**: when it started and what changed at that moment. Quote the log lines that prove it.
2. **Cause**: one paragraph, with evidence. Rule out at least one thing in the logs that looks suspicious but isn't the cause, and say how you ruled it out.
3. **Impact, in numbers**: pay requests that failed since the release, and from the reconciliation of the two files: how many bookings were charged but are not marked paid, how many members were charged more than once, and the total amounts in pesos. Show the query or script.
4. **Stop the damage now**: what you would do in the next 15 minutes and why (rollback, config change, or something else). Say what each option risks.
5. **Prevent it**: at least two changes, one in code (tie it to your Day 8 config validation) and one in the release process or alerting.
6. **Message to the PM** (`pm-update.md`, under 200 words, no jargon): what happened, who is affected, what you need decided and by whom, and when you'll send the next update.
7. **Ticket** (`ticket-reconciliation.md`): the follow-up work to refund or fix the affected members, written so another developer can pick it up without asking you anything.

## Also today (code, PR)

- Add `GET /ready` that returns 200 only when the database answers, and 503 otherwise (keep `/health` as the "process is up" check).
- Add a test for `/ready`.
- Structured logs on the pay path (moved from Day 5; skip if you did the Day 5 stretch): install `pino` and log one JSON line per PayLane attempt with the request id, attempt number, duration and outcome. Never log the API key or full request bodies. Replacing the other `console.log` calls is optional.
