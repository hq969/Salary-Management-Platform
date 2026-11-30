import { countries, jobTitles } from "./domain";

/** Reproducible unsigned LCG. No clock or external randomness in seed fixtures. */
export function randomGenerator(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function readNames(text: string) {
  const names = text.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
  if (names.length === 0) throw new Error("Name file must contain at least one non-empty name");
  return names;
}

const titleDepartments = ["Engineering", "Engineering", "Engineering", "Product", "Design", "Data", "Data", "People", "People", "People", "Sales", "Marketing", "Finance", "Customer Success", "Operations", "Engineering"];

export function generateEmployees(firstNames: string[], lastNames: string[], count = 10_000) {
  if (firstNames.length === 0 || lastNames.length === 0) throw new Error("Both name lists are required");
  if (!Number.isInteger(count) || count < 1 || count > 100_000) throw new Error("Count must be an integer between 1 and 100000");
  const random = randomGenerator();
  const pick = (length: number) => Math.floor(random() * length);
  return Array.from({ length: count }, (_, i) => {
    const firstName = firstNames[pick(firstNames.length)]!;
    const lastName = lastNames[pick(lastNames.length)]!;
    const country = countries[pick(countries.length)]!;
    const titleIndex = pick(jobTitles.length);
    const baseUsd = country.code === "IN" ? 18000 : country.code === "US" ? 70000 : 45000;
    const usdSalary = Math.round((baseUsd + random() * baseUsd * 1.8 + (titleIndex === 2 ? 40000 : 0)) / 100) * 100;
    const salary = Math.round(usdSalary / country.usdRate / 100) * 100;
    const statusDraw = random();
    return {
      seedKey: i + 1,
      fullName: `${firstName} ${lastName}`,
      email: `employee.${i + 1}@salarywise.example`,
      jobTitle: jobTitles[titleIndex]!,
      country: country.name,
      salary: salary.toFixed(2),
      department: titleDepartments[titleIndex]!,
      status: statusDraw < 0.93 ? "Active" : statusDraw < 0.97 ? "On leave" : "Inactive",
      startDate: `${2017 + pick(9)}-${String(1 + pick(12)).padStart(2, "0")}-${String(1 + pick(28)).padStart(2, "0")}`,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)),
      updatedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)),
    };
  });
}
