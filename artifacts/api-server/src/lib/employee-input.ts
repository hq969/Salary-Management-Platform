import { CreateEmployeeBody } from "@workspace/api-zod";
import { getCountry, hasCentPrecision, isCalendarDate } from "@workspace/db/domain";
import { parseInput, HttpError } from "./http-error";

export function parseEmployeeInput(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new HttpError(400, "An employee object is required");
  const data = { ...raw } as Record<string, unknown>;
  for (const field of ["fullName", "email", "jobTitle", "country", "department"]) {
    if (typeof data[field] === "string") data[field] = (data[field] as string).trim();
  }
  if (typeof data.email === "string") data.email = data.email.toLowerCase();
  const parsed = parseInput(CreateEmployeeBody, data);
  if (!getCountry(parsed.country)) throw new HttpError(400, "Choose a supported country");
  if (!hasCentPrecision(parsed.salary)) throw new HttpError(400, "Salary must have at most two decimal places");
  if (typeof data.startDate !== "string" || !isCalendarDate(data.startDate)) throw new HttpError(400, "Start date must be a real date between 1900 and 2100 in YYYY-MM-DD format");
  return { ...parsed, startDate: data.startDate };
}
