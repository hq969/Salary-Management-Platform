import { pool } from "@workspace/db";
import { fxNote, getCountry, salaryBuckets } from "@workspace/db/domain";

const amountUsd = "(e.salary * c.usd_rate)";
const joins = "FROM employees e JOIN countries c ON c.name=e.country";
const round = (value: unknown) => Math.round(Number(value ?? 0) * 100) / 100;
const metrics = (amount: string) => `count(*)::integer AS count,
  coalesce(min(${amount}),0) AS minimum, coalesce(max(${amount}),0) AS maximum,
  coalesce(avg(${amount}),0) AS average, coalesce(sum(${amount}),0) AS total`;

type GroupRow = { name: string; currency: string; count: number; average: string; minimum: string; maximum: string; total: string };
const groupRow = (row: GroupRow) => ({ ...row, average: round(row.average), minimum: round(row.minimum), maximum: round(row.maximum), total: round(row.total) });

export async function dashboard() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const summary = await client.query(`SELECT count(*)::integer AS "totalEmployees",
      count(*) FILTER (WHERE e.status='Active')::integer AS "activeEmployees",
      count(DISTINCT e.country)::integer AS "countryCount", count(DISTINCT e.department)::integer AS "departmentCount",
      coalesce(sum(${amountUsd}),0) AS "annualPayrollUsd", coalesce(avg(${amountUsd}),0) AS "averageSalaryUsd" ${joins}`);
    const byCountry = await client.query<GroupRow>(`SELECT e.country AS name, 'USD' AS currency, ${metrics(amountUsd)} ${joins} GROUP BY e.country ORDER BY total DESC, e.country`);
    const byDepartment = await client.query<GroupRow>(`SELECT e.department AS name, 'USD' AS currency, ${metrics(amountUsd)} ${joins} GROUP BY e.department ORDER BY total DESC, e.department`);
    await client.query("COMMIT");
    const data = summary.rows[0]!;
    return { ...data, annualPayrollUsd: round(data.annualPayrollUsd), averageSalaryUsd: round(data.averageSalaryUsd), byCountry: byCountry.rows.map(groupRow), byDepartment: byDepartment.rows.map(groupRow), fxNote };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function salaryInsights(country?: string, jobTitle?: string) {
  const values: string[] = [];
  const filters: string[] = [];
  if (country) { values.push(country); filters.push(`e.country=$${values.length}`); }
  if (jobTitle) { values.push(jobTitle); filters.push(`e.job_title=$${values.length}`); }
  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const amount = country ? "e.salary" : amountUsd;
  const currency = country ? getCountry(country)!.currency : "USD";
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const result = await client.query(`SELECT ${metrics(amount)}, coalesce(percentile_cont(0.5) WITHIN GROUP (ORDER BY ${amount}),0) AS median ${joins} ${where}`, values);
    const summary = result.rows[0]!;
    const byCountry = await client.query<GroupRow>(`SELECT e.country AS name, c.currency, ${metrics("e.salary")} ${joins} ${where} GROUP BY e.country,c.currency ORDER BY count DESC,e.country`, values);
    const byJobTitle = await client.query<GroupRow>(`SELECT e.job_title AS name, $${values.length + 1}::text AS currency, ${metrics(amount)} ${joins} ${where} GROUP BY e.job_title ORDER BY average DESC,e.job_title`, [...values, currency]);
    const buckets = summary.count > 0 ? salaryBuckets(Number(summary.minimum), Number(summary.maximum)) : [];
    let distribution: { min: number; max: number; label: string; count: number }[] = [];
    if (buckets.length > 0) {
      const min = Number(summary.minimum);
      const max = Number(summary.maximum);
      // width_bucket max goes into overflow; clamp to the last bucket, preserving total counts.
      const expression = min === max ? "0" : `least(5, greatest(0, floor(((${amount}) - $${values.length + 1}::numeric) / $${values.length + 2}::numeric)))::integer`;
      const bucketValues = min === max ? values : [...values, min, (max - min) / 6];
      const counts = await client.query<{ bucket: number; count: number }>(`SELECT ${expression} AS bucket,count(*)::integer AS count ${joins} ${where} GROUP BY bucket`, bucketValues);
      distribution = buckets.map((bucket, index) => ({ ...bucket, count: counts.rows.find((r) => r.bucket === index)?.count ?? 0 }));
    }
    await client.query("COMMIT");
    return {
      count: summary.count, minimum: round(summary.minimum), maximum: round(summary.maximum),
      average: round(summary.average), median: round(summary.median), total: round(summary.total),
      currency, country: country ?? null, jobTitle: jobTitle ?? null,
      byCountry: byCountry.rows.map(groupRow), byJobTitle: byJobTitle.rows.map(groupRow), distribution, fxNote,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
