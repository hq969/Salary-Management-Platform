import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { countries, jobTitles, departments, statuses, fxNote, getCountry } from "@workspace/db/domain";
import { GetMetadataResponse, GetDashboardResponse, GetSalaryInsightsQueryParams, GetSalaryInsightsResponse, GetActivityResponse } from "@workspace/api-zod";
import { parseInput, HttpError } from "../lib/http-error";
import { dashboard, salaryInsights } from "../services/insights";

const router: IRouter = Router();
router.get("/metadata", async (_req, res): Promise<void> => {
  const [titlesResult, departmentsResult] = await Promise.all([
    pool.query<{ value: string }>("SELECT DISTINCT job_title AS value FROM employees"),
    pool.query<{ value: string }>("SELECT DISTINCT department AS value FROM employees"),
  ]);
  const result = {
    countries, statuses, fxNote,
    jobTitles: [...new Set([...jobTitles, ...titlesResult.rows.map((r) => r.value)])].sort(),
    departments: [...new Set([...departments, ...departmentsResult.rows.map((r) => r.value)])].sort(),
  };
  res.json(GetMetadataResponse.parse(result));
});
router.get("/dashboard", async (_req, res): Promise<void> => {
  res.json(GetDashboardResponse.parse(await dashboard()));
});
router.get("/insights", async (req, res): Promise<void> => {
  const query = parseInput(GetSalaryInsightsQueryParams, req.query);
  if (query.country && !getCountry(query.country)) throw new HttpError(400, "Unsupported country");
  if ((query.jobTitle?.length ?? 0) > 100) throw new HttpError(400, "Job title is too long");
  res.json(GetSalaryInsightsResponse.parse(await salaryInsights(query.country || undefined, query.jobTitle || undefined)));
});
router.get("/activity", async (_req, res): Promise<void> => {
  const result = await pool.query(`SELECT id,action,employee_name AS "employeeName",description,created_at AS "createdAt"
    FROM employee_activity ORDER BY created_at DESC,id DESC LIMIT 12`);
  res.json(GetActivityResponse.parse(result.rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))));
});
export default router;
