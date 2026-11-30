/** Fixed illustrative rates: USD per one unit of local currency, not a live FX feed. */
export const countries = [
  { name: "United States", code: "US", currency: "USD", usdRate: 1 },
  { name: "United Kingdom", code: "GB", currency: "GBP", usdRate: 1.27 },
  { name: "India", code: "IN", currency: "INR", usdRate: 0.012 },
  { name: "Germany", code: "DE", currency: "EUR", usdRate: 1.08 },
  { name: "Canada", code: "CA", currency: "CAD", usdRate: 0.74 },
  { name: "Australia", code: "AU", currency: "AUD", usdRate: 0.66 },
  { name: "Singapore", code: "SG", currency: "SGD", usdRate: 0.75 },
  { name: "Netherlands", code: "NL", currency: "EUR", usdRate: 1.08 },
] as const;

export const fxNote = "Annual gross salaries; all employment statuses included. Country figures use local currency. Global totals use fixed illustrative USD conversion rates, not live FX.";
export const jobTitles = [
  "Software Engineer", "Senior Software Engineer", "Engineering Manager",
  "Product Manager", "Product Designer", "Data Analyst", "Data Scientist",
  "HR Specialist", "HR Manager", "Recruiter", "Account Executive",
  "Marketing Manager", "Finance Analyst", "Customer Success Manager",
  "Operations Manager", "QA Engineer",
] as const;
export const departments = ["Engineering", "Product", "Design", "Data", "People", "Sales", "Marketing", "Finance", "Customer Success", "Operations"] as const;
export const statuses = ["Active", "On leave", "Inactive"] as const;

export function getCountry(name: string) {
  return countries.find((country) => country.name === name);
}

/** Decimal validation tolerates binary floating point but never silently rounds input. */
export function hasCentPrecision(value: number) {
  return Number.isFinite(value) && Math.abs(value * 100 - Math.round(value * 100)) < 0.00001;
}

export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > "2100-12-31") return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function employeeCode(id: number) {
  return `EMP-${String(id).padStart(5, "0")}`;
}

export function salaryBuckets(min: number, max: number) {
  if (min === max) return [{ min, max, label: `${Math.round(min).toLocaleString("en-US")}` }];
  const width = (max - min) / 6;
  return Array.from({ length: 6 }, (_, index) => ({
    min: min + index * width,
    max: index === 5 ? max : min + (index + 1) * width,
    label: `${Math.round(min + index * width).toLocaleString("en-US")}–${Math.round(index === 5 ? max : min + (index + 1) * width).toLocaleString("en-US")}`,
  }));
}
