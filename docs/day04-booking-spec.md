# Day 4: POST /bookings

A member books a campsite. Today `POST /bookings` returns 501. Build it.

## Request

```http
POST /bookings
Content-Type: application/json
X-Member-Id: 1

{ "memberId": 1, "campsiteId": 3, "startDate": "2027-03-10", "endDate": "2027-03-12", "guests": 2 }
```

## Rules

| # | Rule | Response if broken |
|---|---|---|
| R1 | All five fields are required. `memberId`, `campsiteId`, `guests` are positive integers. Dates are `YYYY-MM-DD` and real calendar dates (`2027-02-30` is not). | 400 |
| R2 | Fields that are not in the list above are rejected, not ignored (a client must not be able to send `status` or `totalCents`). | 400 |
| R3 | `startDate` is today or later (server date). | 400 |
| R4 | A booking is 1 to 14 nights (`endDate` minus `startDate`). | 400 |
| R5 | The member and the campsite exist. | 404 |
| R6 | `guests` is at most the campsite's `capacity`. | 422 |
| R7 | The campsite has no other booking with status `confirmed` or `paid` whose dates overlap (a stay ending on the 12th does not overlap one starting on the 12th). | 409 |
| R8 | `totalCents` = nights × the campsite's `nightly_rate_cents`, computed on the server. | — |
| R9 | On success: 201, the created booking in camelCase, status `confirmed`, and a `Location: /bookings/<id>` header. | 201 |
| R10 | The `X-Member-Id` header identifies the signed-in member (a stand-in for real authentication, which comes later). Missing or not a positive integer: 401. A member can only book for themselves: `memberId` in the body must equal the header, otherwise 403. Check this before R5, so the API never tells one member whether another member exists. | 401 / 403 |

## Errors

Every error response from `POST /bookings` uses Problem Details (RFC 9457), `Content-Type: application/problem+json`:

```json
{ "type": "about:blank", "title": "Validation failed", "status": 400,
  "detail": "2 fields are invalid",
  "errors": [ { "field": "endDate", "message": "must be after startDate" } ] }
```

The fallback error handler in `src/app.ts` must not return error details or stack traces to the client.

**Stretch (not needed to pass):** replace `sendError` in `src/lib/problem.ts` so every other route returns the same shape.

## Must

- Validate with a schema library on the server (Zod is installed). The schema is the single place the rules R1–R4 live.
- All SQL uses parameters (`$1, $2`), never string building.
- The overlap check and the insert run in **one transaction**, and the campsite row is locked first (`SELECT ... FOR UPDATE`) so two requests for the same dates can't both succeed.
- Tests in `tests/bookings-create.test.ts`: one success test, and at least one rejected-input test for each of R1–R7 and R10.
- Read first: the Broken Object Level Authorization module of *API Security with the OWASP API Security Top 10* (Pluralsight). R10 is the same class of bug: an API that trusts an id the client sent.

## Core and stretch

Everything above "Stretch" is the core of today and is what passes the day. Do the core first. If your Day 4 PR is not open by the end of the day, say so in your EOD email with what is left; the stretch then waits (pick it up on a later day when you have time, or skip it).
