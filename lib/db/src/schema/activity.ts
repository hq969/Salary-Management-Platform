import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const activityTable = pgTable("employee_activity", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  employeeName: text("employee_name").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const insertActivitySchema = createInsertSchema(activityTable).omit({ id: true, createdAt: true });
export type ActivityRow = typeof activityTable.$inferSelect;
