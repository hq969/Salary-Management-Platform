import app from "./app";
import { logger } from "./lib/logger";
import { db, countriesTable } from "@workspace/db";
import { countries } from "@workspace/db/domain";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Reference data only: fresh published databases must support employee creation
// even when demo employee fixtures have not been copied. Never run startup DDL.
await db.insert(countriesTable)
  .values(countries.map((country) => ({ ...country, usdRate: String(country.usdRate) })))
  .onConflictDoNothing();

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
