# Salarywise

Full-stack salary management assessment for an HR manager managing 10,000 synthetic employees.

## Run and verify

- API workflow: `artifacts/api-server: API Server`
- Web workflow: `artifacts/salarywise: web`
- `pnpm seed` — deterministic, non-destructive 10,000-employee seed
- `pnpm test` — fast deterministic unit tests
- `pnpm typecheck` — full workspace TypeScript checks
- `pnpm --filter @workspace/api-spec run codegen` — regenerate hooks and validators after API contract changes
- `pnpm --filter @workspace/db run push` — schema changes in development only

## Stack and locations

- React/Vite frontend: `artifacts/salarywise`
- Express 5 backend: `artifacts/api-server`
- PostgreSQL/Drizzle: `lib/db`
- OpenAPI source of truth: `lib/api-spec/openapi.yaml`
- Seed data and scripts: `scripts`
- Design and engineering rationale: `docs/architecture.md`
- Assessment mapping and verification: `docs/assessment.md`

## Product and constraints

This is a public, synthetic-only assessment demo. No sign-in is enabled. Never load real HR data without adding managed authentication and authorization.

Salaries are annual gross local-currency amounts. Country determines currency. Country changes do not auto-convert salary; confirm the new amount. Global comparisons convert to USD using fixed illustrative rates, not live FX. All statuses are included in compensation metrics.

The supplied assessment requests CRUD UI, country and job-title salary insights, 10,000 seed records combining first/last-name files, meaningful tests, incremental commits, architecture/AI notes, deployed software, and a video demo. See README for outstanding user publishing action and reproducible recording.

## Engineering decisions

- Contract first: generate types/validators before wiring client and server.
- Batched, locked, idempotent seeding preserves existing fixture edits instead of resetting.
- SQL computes metrics on the server; no loading all employees into React.
- Mutations and activity are atomic; read responses use repeatable-read snapshots.
- Replit Publish manages production schema; never add startup DDL or custom production migration scripts.

Generated videos and screenshots live in ignored `generated-artifacts/`, not Git.
