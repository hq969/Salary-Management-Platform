import { pool } from "@workspace/db";
import { employeeCode } from "@workspace/db/domain";
import { HttpError } from "../lib/http-error";
import type { parseEmployeeInput } from "../lib/employee-input";

type EmployeeInput = ReturnType<typeof parseEmployeeInput>;
type EmployeeRecord = {
  id: number; fullName: string; email: string; jobTitle: string; country: string;
  salary: string; department: string; status: string; startDate: string;
  currency: string; createdAt: Date; updatedAt: Date;
};
export const employeeSelect = `e.id, e.full_name AS "fullName", e.email, e.job_title AS "jobTitle",
  e.country, e.salary, e.department, e.status, to_char(e.start_date, 'YYYY-MM-DD') AS "startDate",
  c.currency, e.created_at AS "createdAt", e.updated_at AS "updatedAt"`;

export function serializeEmployee(row: EmployeeRecord) {
  return { ...row, salary: Number(row.salary), employeeCode: employeeCode(row.id),
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}

export async function getEmployee(id: number) {
  const result = await pool.query<EmployeeRecord>(`SELECT ${employeeSelect} FROM employees e JOIN countries c ON c.name = e.country WHERE e.id = $1`, [id]);
  if (!result.rows[0]) throw new HttpError(404, "Employee not found");
  return serializeEmployee(result.rows[0]);
}

export async function saveEmployee(input: EmployeeInput, id?: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const values = [input.fullName, input.email, input.jobTitle, input.country, input.salary.toFixed(2), input.department, input.status, input.startDate];
    let employeeId: number;
    if (id !== undefined) {
      const result = await client.query<{ id: number }>(`UPDATE employees SET
        full_name=$1, email=$2, job_title=$3, country=$4, salary=$5, department=$6, status=$7, start_date=$8, updated_at=now()
        WHERE id=$9 RETURNING id`, [...values, id]);
      if (!result.rows[0]) throw new HttpError(404, "Employee not found");
      employeeId = result.rows[0].id;
    } else {
      const result = await client.query<{ id: number }>(`INSERT INTO employees
        (full_name,email,job_title,country,salary,department,status,start_date)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, values);
      employeeId = result.rows[0]!.id;
    }
    await client.query(`INSERT INTO employee_activity (action, employee_name, description) VALUES ($1,$2,$3)`,
      [id === undefined ? "created" : "updated", input.fullName, `${id === undefined ? "Added to" : "Updated in"} ${input.department} · ${input.jobTitle}`]);
    const result = await client.query<EmployeeRecord>(`SELECT ${employeeSelect} FROM employees e JOIN countries c ON c.name=e.country WHERE e.id=$1`, [employeeId]);
    await client.query("COMMIT");
    return serializeEmployee(result.rows[0]!);
  } catch (error) {
    await client.query("ROLLBACK");
    if ((error as { code?: string }).code === "23505") throw new HttpError(409, "An employee with this email already exists");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteEmployee(id: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ full_name: string }>("DELETE FROM employees WHERE id=$1 RETURNING full_name", [id]);
    if (!result.rows[0]) throw new HttpError(404, "Employee not found");
    await client.query("INSERT INTO employee_activity (action,employee_name,description) VALUES ($1,$2,$3)",
      ["deleted", result.rows[0].full_name, "Removed from the employee directory"]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
