# AI-assisted implementation

## How AI was used

The user's uploaded assessment was treated as the acceptance source. An AI coding agent established the product scope and OpenAPI contract, implemented the database schema, seed script, backend services, tests, and documentation. A specialized frontend design agent built the UI against the generated API hooks in parallel with backend implementation.

## Representative instructions used

- “Build the complete React frontend for Salarywise, a compensation workspace for an HR manager overseeing 10,000 people across countries.”
- “Use real generated API hooks for all data and mutations; no fake data or dead controls.”
- “All salaries annual gross in country's local currency; global comparisons normalized to USD using clearly disclosed fixed illustrative rates (not live).”
- “Confirm delete with employee name. Show loading/error/retry/empty states.”
- “Invalidate all affected lists/details/dashboard/insights/activity after mutations.”
- “No authentication in assessment demo; label synthetic demo data clearly and do not imply auth/security is enabled.”

## Correctness controls

AI-generated code was constrained by an explicit API contract and generated TypeScript/Zod types. Strict TypeScript checks, executable unit tests, real database seeding, live API reads, workflow logs, and a rendered preview were used to detect concrete integration issues.

Generated Zod date validators coerce dates, so request validation additionally checks the original `YYYY-MM-DD` string against real calendar dates. Response schemas are checked without replacing date-only output strings with coerced Date objects.

## Important boundaries

There is no AI feature in the application itself, and no employee data is sent to an LLM at runtime. All seeded people and email addresses are synthetic. No external live exchange-rate claim, load-test claim, production security claim, or deployment claim is made.
