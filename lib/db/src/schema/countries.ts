import { pgTable, text, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const countriesTable = pgTable("countries", {
  name: text("name").primaryKey(),
  code: text("code").notNull().unique(),
  currency: text("currency").notNull(),
  usdRate: numeric("usd_rate", { precision: 12, scale: 6 }).notNull(),
});
export const insertCountrySchema = createInsertSchema(countriesTable);
export type CountryRow = typeof countriesTable.$inferSelect;
