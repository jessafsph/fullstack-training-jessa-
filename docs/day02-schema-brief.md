# Day 2: Make the database protect itself

The previous team created `migrations/001_init.sql` with no foreign keys, no unique rules and no checks. Bookings were also imported from an old system in 2024. Your job is to make bad data impossible from now on, without losing good data.

## Part 1: Read the schema and the data (SQL drills)

Write your queries in `sql/day02-queries.sql`, run them with `npm run db:sql -- --file sql/day02-queries.sql`, and paste each result (row count or values) as a comment under the query.

1. How many bookings, members, campsites and parks are there?
2. Top 5 parks by number of confirmed bookings in 2025 (park name, count). Use JOINs, not subqueries per row.
3. For member 42: number of bookings per status.
4. Average nights per booking per region (one decimal).
5. Campsites with no bookings at all (count).
6. Revenue (sum of `total_cents`, shown in pesos with two decimals) per month for 2025, confirmed and paid bookings only.

## Part 2: Find the bad data

Write one query per rule that returns the rows breaking it (`sql/day02-bad-data.sql`), with the count as a comment:

- a booking whose `end_date` is not after its `start_date`
- a booking whose `campsite_id` or `member_id` does not exist
- a booking whose `status` is not one of `confirmed`, `cancelled`, `paid`
- a booking with fewer than 1 guest
- two members whose emails are the same apart from upper/lower case
- a booking with more guests than the campsite's capacity

## Part 3: Migration `002_constraints.sql`

1. Decide, for each kind of bad row, whether to fix it, delete it, or keep it. Write the decision and the reason in `docs/day02-data-decisions.md` (one line each). Think about who would ask about a deleted booking.
2. Put the data fixes **first** in the migration, then add the rules: foreign keys, `CHECK` constraints (dates, status values, guests, positive rates and capacity), and a unique rule on member email that ignores case.
3. Rules that can't be a `CHECK` (guests vs. capacity is in another table) go in your notes as "enforced in the API, Day 4".
4. Run it on your seeded data (`npm run db:migrate`), then try to insert one bad row of each kind with `npm run db:sql` and paste the error you get.
5. Add an ER diagram in Mermaid (`docs/erd.md`) with the five tables and their relationships.

`npm test` must still pass: the test fixtures are clean data.
