import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { db, pool, countriesTable, employeesTable, activityTable } from "@workspace/db";
import { countries } from "@workspace/db/domain";
import { generateEmployees, readNames } from "@workspace/db/seed-data";
import { sql } from "drizzle-orm";

const started = performance.now();
try {
  const [firstText, lastText] = await Promise.all([
    readFile(new URL("../data/first_names.txt", import.meta.url), "utf8"),
    readFile(new URL("../data/last_names.txt", import.meta.url), "utf8"),
  ]);
  const rows = generateEmployees(readNames(firstText), readNames(lastText));
  let inserted = 0;
  await db.transaction(async (tx) => {
    // Serialize parallel developer runs. No TRUNCATE: manual changes are preserved.
    await tx.execute(sql`select pg_advisory_xact_lock(847291)`);
    await tx.insert(countriesTable).values(countries.map((c) => ({ ...c, usdRate: String(c.usdRate) }))).onConflictDoNothing();
    for (let offset = 0; offset < rows.length; offset += 1000) {
      const created = await tx.insert(employeesTable).values(rows.slice(offset, offset + 1000)).onConflictDoNothing().returning({ id: employeesTable.id });
      inserted += created.length;
    }
    if (inserted > 0) {
      await tx.insert(activityTable).values({
        action: "seeded", employeeName: "Demo workspace",
        description: `Added ${inserted.toLocaleString("en-US")} synthetic employees from first_names.txt and last_names.txt`,
      });
    }
  });
  process.stdout.write(JSON.stringify({ generated: rows.length, inserted, elapsedMs: Math.round(performance.now() - started), batchSize: 1000 }) + "\n");
} catch (error) {
  process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : "Unknown error"}\n`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
