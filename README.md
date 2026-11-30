# Salarywise

A usable, full-stack salary management assessment for an HR manager working with 10,000 employees.

## What works

- Add, view, edit, and permanently delete employees through the React UI.
- Search names, email addresses, employee codes, and job titles; filter by country, department, title, and employment status.
- Server-side paging and deterministic sorting rather than downloading all 10,000 records.
- Country salary minimum, maximum, average, median, payroll total, and distribution.
- Average salary by job title within a country; country and title filters can be combined.
- Global payroll, headcount, active employee count, and department/country breakdowns.
- Database-backed change history, written in the same transaction as every employee mutation.

## Quick start

Requires Node.js 24, pnpm 10, and PostgreSQL. The Replit project already supplies the database connection through `DATABASE_URL`; never put credentials in a committed file.

```sh
pnpm install --frozen-lockfile
pnpm --filter @workspace/db run push  # development database only
pnpm seed
pnpm test
pnpm typecheck
```

In Replit, start the **API Server** and **Salarywise web** workflows. Open the Salarywise preview. The frontend is served at `/`, the API at `/api`.

For a local checkout outside Replit, use two terminals:

```sh
# Terminal 1, with DATABASE_URL supplied by your environment
PORT=8080 pnpm --filter @workspace/api-server run dev

# Terminal 2
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/salarywise run dev
```

Local non-Replit development additionally needs a reverse proxy forwarding `/api` to port 8080 and `/` to port 5173. Replit provides this routing automatically. Do not put a localhost backend URL into frontend code.

## Repeatable 10,000-employee seed

```sh
pnpm seed
```

Names combine entries in `scripts/data/first_names.txt` and `scripts/data/last_names.txt`. Since the assessment did not attach the actual source name files, this repository includes authored sample lists; replace them with the assessment's originals if provided.

- Deterministic PRNG, dates, emails, and seed keys.
- Ten batches of 1,000 rows inside one transaction.
- An advisory transaction lock serializes concurrent seed runs.
- Unique seed keys and emails with conflict-ignore make reruns safe without wiping developer edits.
- No deletion or truncation. Rerunning fills missing fixtures and leaves existing rows unchanged, including their edits. It can restore a fixture explicitly deleted by a developer.
- Example measured in this environment: **10,000 inserts in 915 ms**; repeat run **0 inserts in 795 ms**. These are observations, not hardware-independent guarantees.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm test` | Fast deterministic unit tests, no database or network required |
| `pnpm typecheck` | TypeScript across shared libraries, backend, and frontend |
| `pnpm seed` | Insert missing synthetic fixtures |
| `pnpm --filter @workspace/api-spec run codegen` | Generate client hooks and server validators after contract edits |
| `pnpm --filter @workspace/scripts run demo` | Record a repeatable UI video against a running demo app |

## Salary semantics

`salary` is annual gross compensation in the employee country's currency, stored as PostgreSQL `numeric(14,2)`. Country selection determines currency. Changing country does **not** convert the saved number; the UI warns the user to confirm the amount.

Country insights use local currency. Global totals and comparisons use explicitly fixed, illustrative **USD per local currency unit** conversion rates, not live market rates. All employment statuses (Active, On leave, Inactive) are included in salary statistics. Headcount and active headcount are separate measures.

## Demo and deployment

This is an **unauthenticated assessment demo with synthetic data**. Anyone with its URL can view and change the demo records. Do not import real employee or salary information. Before using real data, add managed authentication, HR authorization, and organizational isolation; replace illustrative FX rates with an agreed, dated source.

Use Replit's Publish action to publish the running project. Publishing remains a user action; this repository does not claim an already-live deployment. The platform applies development schema changes to its managed production database during Publish. Seed data separately in the intended environment if it is not copied by your publishing choices. Startup initializes only missing country reference rows so new employees can be added in an empty published database. The app never performs DDL, inserts employee fixtures, or destructively resets data on startup.

The reproducible demo recording script writes `generated-artifacts/salarywise-demo.mp4`. Generated video is intentionally excluded from Git and deployment images; the script and walkthrough are committed instead.

## Engineering artifacts

- [Architecture and trade-offs](docs/architecture.md)
- [Assessment requirements and verification](docs/assessment.md)
- [Intentional AI usage](docs/ai-usage.md)
- [Demo walkthrough](docs/demo.md)
