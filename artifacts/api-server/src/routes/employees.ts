import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import {
  ListEmployeesQueryParams, ListEmployeesResponse, GetEmployeeParams, GetEmployeeResponse,
  CreateEmployeeResponse, UpdateEmployeeParams, UpdateEmployeeResponse, DeleteEmployeeParams,
} from "@workspace/api-zod";
import { getCountry } from "@workspace/db/domain";
import { parseInput, HttpError } from "../lib/http-error";
import { parseEmployeeInput } from "../lib/employee-input";
import { employeeSelect, serializeEmployee, getEmployee, saveEmployee, deleteEmployee } from "../services/employees";

const router: IRouter = Router();
router.get("/employees", async (req, res): Promise<void> => {
  const query = parseInput(ListEmployeesQueryParams, req.query);
  if (query.country && !getCountry(query.country)) throw new HttpError(400, "Unsupported country");
  const filters: string[] = [];
  const values: (string | number)[] = [];
  for (const [field, value] of [
    ["e.country", query.country], ["e.job_title", query.jobTitle],
    ["e.department", query.department], ["e.status", query.status],
  ] as const) {
    if (value) { values.push(value); filters.push(`${field}=$${values.length}`); }
  }
  if (query.search?.trim()) {
    // Escape LIKE metacharacters: a user's % or _ is a literal search character.
    values.push(`%${query.search.trim().replace(/[\\%_]/g, "\\$&")}%`);
    filters.push(`(e.full_name ILIKE $${values.length} OR e.email ILIKE $${values.length} OR e.job_title ILIKE $${values.length} OR ('EMP-' || lpad(e.id::text, greatest(5,length(e.id::text)), '0')) ILIKE $${values.length})`);
  }
  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const sort = { name: "e.full_name ASC,e.id ASC", salaryAsc: "(e.salary*c.usd_rate) ASC,e.id ASC", salaryDesc: "(e.salary*c.usd_rate) DESC,e.id DESC", newest: "e.created_at DESC,e.id DESC" }[query.sort ?? "newest"];
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const count = await client.query<{ total: number }>(`SELECT count(*)::integer AS total FROM employees e ${where}`, values);
    const result = await client.query(`SELECT ${employeeSelect} FROM employees e JOIN countries c ON c.name=e.country ${where} ORDER BY ${sort} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
    await client.query("COMMIT");
    const total = count.rows[0]!.total;
    const body = { items: result.rows.map(serializeEmployee), total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
    ListEmployeesResponse.parse(body);
    res.json(body);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
});

router.get("/employees/:id", async (req, res): Promise<void> => {
  const { id } = parseInput(GetEmployeeParams, req.params);
  const employee = await getEmployee(id);
  GetEmployeeResponse.parse(employee);
  res.json(employee);
});
router.post("/employees", async (req, res): Promise<void> => {
  const employee = await saveEmployee(parseEmployeeInput(req.body));
  CreateEmployeeResponse.parse(employee);
  res.status(201).json(employee);
});
router.put("/employees/:id", async (req, res): Promise<void> => {
  const { id } = parseInput(UpdateEmployeeParams, req.params);
  const employee = await saveEmployee(parseEmployeeInput(req.body), id);
  UpdateEmployeeResponse.parse(employee);
  res.json(employee);
});
router.delete("/employees/:id", async (req, res): Promise<void> => {
  const { id } = parseInput(DeleteEmployeeParams, req.params);
  await deleteEmployee(id);
  res.status(204).send();
});
export default router;
