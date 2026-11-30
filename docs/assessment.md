# Assessment checklist and verification

| Requirement | Implementation |
| --- | --- |
| End-to-end backend and UI | Express API + React app + PostgreSQL |
| Add/view/update/delete employees via UI | Directory forms, record detail panel, named delete confirmation |
| Full name, title, country, salary | Required fields with server and client validation |
| Additional meaningful employee fields | Unique work email, department, status, start date |
| Country min, max, average | Salary insights country filter |
| Job-title average within country | Combined country/title filters and grouped title breakdown |
| Additional useful insights | Median, payroll, distribution, active headcount, department/country breakdowns, change log |
| 10,000 employees from name files | `pnpm seed`, authored first/last name lists |
| Regular high-performance seeding | Batch size 1,000, one transaction, stable keys, no destructive reset |
| Meaningful fast unit tests | 22 deterministic tests, no network/database setup |
| Maintainable structure | Contract-first shared types, thin routes, isolated services/domain |
| Incremental commit history | Contract/schema/seed; backend; frontend; verification/docs/demo |
| Design/product/AI artifacts | README and docs in this directory |
| Deployed software | Deployment-ready project; final Publish is pending user action |
| Video demo | Reproducible recording script and generated downloadable MP4 |

## Verification performed

- `pnpm test`: 22 passing tests (11 shared-domain/seed, 11 API validation).
- `pnpm typecheck`: passed across libraries, API, frontend, and scripts.
- First seed: 10,000 inserted in 915 ms.
- Immediate seed rerun: zero inserted in 795 ms, no duplicate fixture population.
- Both managed workflows started and served requests.
- Live read requests returned global dashboard data and India/Software Engineer cohort statistics.
- Preview screenshot inspected for successful real-data rendering.
- Video recording demonstrates actual application navigation and employee management.

Tests exercise missing fields, normalized emails, whitespace, unsupported countries/status, salary bounds/precision, date overflow/leap years, server-owned fields, paging limits, sort allowlisting, search length, ID coercion, salary cohort parameters, deterministic fixture generation, unique keys, name parsing, and salary bucket boundaries.

The first build does not claim an automated end-to-end regression suite, database integration test coverage, load testing, a security review, live FX integration, or an already-published URL. The demo is not a test suite. These limits are explicit rather than overstating readiness.
