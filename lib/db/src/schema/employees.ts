import { sql } from "drizzle-orm";
import { pgTable, text, serial, numeric, date, timestamp, integer, index, check } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { countriesTable } from "./countries";

export const employeesTable = pgTable("employees", {
  id: serial("id").primaryKey(),
  seedKey: integer("seed_key").unique(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  jobTitle: text("job_title").notNull(),
  country: text("country").notNull().references(() => countriesTable.name),
  salary: numeric("salary", { precision: 14, scale: 2 }).notNull(),
  department: text("department").notNull(),
  status: text("status").notNull().default("Active"),
  startDate: date("start_date", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("employees_country_job_idx").on(table.country, table.jobTitle),
  index("employees_department_idx").on(table.department),
  index("employees_status_idx").on(table.status),
  index("employees_created_idx").on(table.createdAt, table.id),
  index("employees_name_idx").on(table.fullName, table.id),
  index("employees_salary_idx").on(table.salary, table.id),
  check("employee_salary_bounds", sql`${table.salary} >= 0 AND ${table.salary} <= 1000000000`),
  check("employee_status_values", sql`${table.status} IN ('Active', 'On leave', 'Inactive')`),
  check("employee_name_not_blank", sql`length(trim(${table.fullName})) BETWEEN 2 AND 120`),
  check("employee_email_normalized", sql`${table.email} = lower(trim(${table.email}))`),
]);
export const insertEmployeeSchema = createInsertSchema(employeesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type EmployeeRow = typeof employeesTable.$inferSelect;
