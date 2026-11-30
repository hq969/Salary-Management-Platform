# Architecture and product decisions

## Product framing

The HR manager's primary jobs are maintaining a trustworthy employee directory and comparing compensation within a meaningful geographic/job cohort. The initial product deliberately excludes payroll disbursement, tax calculation, benefits, approval workflows, and financial forecasts.

Additional fields are work email (unique identity), department, employment status, and start date. An employee code is derived from a server-owned database ID. Names are not unique: people can share a name.

## System

```mermaid
flowchart LR
  HR[HR manager] --> UI[React + Vite / TanStack Query]
  UI --> API[Express 5 / generated Zod validation]
  API --> PG[(PostgreSQL)]
  Seed[Deterministic bulk seed] --> PG
  Spec[OpenAPI contract] --> UI
  Spec --> API
  PG --- Employees[Employees + countries + activity]
```

### Separation of responsibilities

- `artifacts/salarywise`: UI, interaction state, forms, formatting, query invalidation.
- `artifacts/api-server/src/routes`: validate request parameters, invoke services, validate responses, choose HTTP status.
- `artifacts/api-server/src/services`: SQL reads and transactional writes.
- `lib/db`: schema, shared domain rules, deterministic fixture generator.
- `lib/api-spec/openapi.yaml`: API source of truth; generates React Query hooks and Zod schemas.
- `scripts`: bulk seeding, unit tests for shared domain behavior, demo capture.

## Decisions and trade-offs

1. **TypeScript/Express + React.** No JD-specific language/framework was supplied, so the provided TypeScript stack avoids introducing a second runtime. React meets the assessment constraint.
2. **PostgreSQL instead of SQLite.** The assessment permits any relational database. PostgreSQL supports concurrent reviewers, exact decimal storage, SQL aggregation/percentiles, transactions, and the hosting environment's persistent managed storage.
3. **Server-side pagination and SQL aggregates.** A directory request returns at most 100 employees. Min/max/average/count/median run against the database rather than a downloaded client dataset. Country/title composite, department, status, name, salary, and creation-order indexes support common paths.
4. **Numeric money and explicit currencies.** A million INR is not a million USD. Global statistics convert every row before summing/averaging; country statistics stay local. Salary inputs reject more than two decimal places rather than silently rounding. Decimal database results are converted to JSON numbers at the boundary; not intended for payment settlement or accounting-grade FX.
5. **Synchronous aggregates, no cache layer.** At 10,000 records, direct SQL keeps mutations and insights consistent without cache invalidation on the server. Read-only repeatable-read transactions keep each dashboard/list/insights response internally coherent while others edit.
6. **Transactionally coupled change history.** Add/edit/delete and their activity entry commit together. Deletion removes the employee, but leaves the minimal demo audit description. It is not a compliance-grade, actor-attributed audit system.
7. **Bounded query costs.** Validated pagination caps responses at 100; search is limited to 100 characters; SQL values are parameterized and sort choices come from an allowlist. `ILIKE '%query%'` is intentionally simple at 10k. For much larger directories, benchmark full text/trigram indexes and keyset pagination; offset paging is adequate at this scale.
8. **Assessment access model.** Explicitly public, synthetic-only demo, not a misleading fake login. Real HR deployment needs managed authentication, authorization, data retention policy, monitoring, and organization scoping before real data.

## API outline

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/employees` | Search/filter/page/sort |
| POST | `/api/employees` | Create with normalized unique email |
| GET | `/api/employees/:id` | Employee detail |
| PUT | `/api/employees/:id` | Replace editable fields |
| DELETE | `/api/employees/:id` | Delete with activity record |
| GET | `/api/metadata` | Supported countries, title/department options |
| GET | `/api/dashboard` | Global USD-normalized aggregates |
| GET | `/api/insights?country=India&jobTitle=Software%20Engineer` | Local cohort statistics |
| GET | `/api/activity` | Latest 12 employee changes |
| GET | `/api/healthz` | Process health |

Responses use 201 for creation, 204 for deletion, 400 for invalid inputs, 404 for missing employees, 409 for email conflicts, and a generic 500 for unexpected errors. Internal SQL and employee payloads are not logged. Cross-site browser mutations are rejected, but this is not a substitute for authentication. Updates are last-write-wins; no optimistic concurrency/approval workflow is claimed.

## Performance details

Seed generation is O(n), with two name files read once and generated rows held in memory. Ten batched inserts replace 10,000 network round-trips. A transaction avoids partial datasets; conflict-ignore plus stable unique seed keys prevents duplicate fixtures. A transaction-scoped advisory lock handles concurrent script invocations. Existing fixture edits are preserved.

Country and job-title filters use equality predicates. Query result sizes stay bounded, except small metadata lists and grouped aggregates. The browser polls shared data every 30 seconds and invalidates relevant queries immediately after successful mutations.
