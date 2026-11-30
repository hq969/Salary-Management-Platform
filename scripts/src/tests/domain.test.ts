import { test } from "node:test";
import assert from "node:assert/strict";
import { countries, getCountry, employeeCode, hasCentPrecision, isCalendarDate, salaryBuckets } from "@workspace/db/domain";
import { generateEmployees, readNames, randomGenerator } from "@workspace/db/seed-data";

test("countries have unique identifiers and valid fixed conversion rates", () => {
  assert.equal(new Set(countries.map((c) => c.name)).size, countries.length);
  assert.equal(new Set(countries.map((c) => c.code)).size, countries.length);
  assert.ok(countries.every((c) => c.usdRate > 0 && /^[A-Z]{3}$/.test(c.currency)));
  assert.equal(getCountry("India")?.currency, "INR");
  assert.equal(getCountry("Unknown"), undefined);
});
test("cent precision accepts valid monetary amounts without floating point false positives", () => {
  for (const value of [0, 0.01, 1.1, 19.99, 12345678.91, 1e9]) assert.equal(hasCentPrecision(value), true);
  for (const value of [1.001, 0.009, NaN, Infinity]) assert.equal(hasCentPrecision(value), false);
});
test("calendar validation checks leap years, bounds, format and impossible days", () => {
  for (const date of ["2024-02-29", "2025-01-01", "1900-01-01", "2100-12-31"]) assert.equal(isCalendarDate(date), true);
  for (const date of ["2025-02-29", "2024-02-30", "2025-13-01", "2025-1-1", "1899-12-31", "2101-01-01", ""]) assert.equal(isCalendarDate(date), false);
});
test("employee codes remain unique beyond five digits", () => {
  assert.equal(employeeCode(1), "EMP-00001");
  assert.equal(employeeCode(100000), "EMP-100000");
});
test("salary buckets cover the range with no gaps or overlaps", () => {
  const buckets = salaryBuckets(20000, 140000);
  assert.equal(buckets.length, 6);
  assert.equal(buckets[0]!.min, 20000);
  assert.equal(buckets[5]!.max, 140000);
  for (let i = 1; i < buckets.length; i++) assert.equal(buckets[i]!.min, buckets[i - 1]!.max);
});
test("identical salaries and zero salaries produce one meaningful bucket", () => {
  assert.deepEqual(salaryBuckets(0, 0), [{ min: 0, max: 0, label: "0" }]);
  assert.equal(salaryBuckets(50000, 50000).length, 1);
});
test("name files handle CRLF, whitespace, blank lines and reject empty lists", () => {
  assert.deepEqual(readNames(" Alice \r\n\nBob\r\n"), ["Alice", "Bob"]);
  assert.throws(() => readNames(" \r\n"), /non-empty/);
});
test("seed generation is deterministic and uses names from both input files", () => {
  const first = ["Asha", "Oliver"];
  const last = ["Patel", "Smith"];
  const rows = generateEmployees(first, last, 50);
  assert.deepEqual(rows, generateEmployees(first, last, 50));
  assert.ok(rows.every((r) => first.some((f) => last.some((l) => r.fullName === `${f} ${l}`))));
});
test("10,000 employee fixtures have unique repeatable keys, valid salaries and dates", () => {
  const rows = generateEmployees(["Asha", "Liam"], ["Patel", "Smith"]);
  assert.equal(rows.length, 10000);
  assert.equal(new Set(rows.map((r) => r.email)).size, 10000);
  assert.equal(new Set(rows.map((r) => r.seedKey)).size, 10000);
  assert.equal(new Set(rows.map((r) => r.country)).size, countries.length);
  assert.ok(rows.every((r) => Number(r.salary) >= 0 && hasCentPrecision(Number(r.salary)) && isCalendarDate(r.startDate)));
});
test("seed rejects invalid sizes and missing names", () => {
  assert.throws(() => generateEmployees([], ["Smith"]));
  assert.throws(() => generateEmployees(["Asha"], []));
  for (const size of [0, -1, 1.5, 100001, NaN]) assert.throws(() => generateEmployees(["Asha"], ["Patel"], size));
});
test("random generation is reproducible, bounded, and varies with seed", () => {
  const a = randomGenerator(42);
  const b = randomGenerator(42);
  const c = randomGenerator(43);
  const sequence = Array.from({ length: 100 }, a);
  assert.deepEqual(sequence, Array.from({ length: 100 }, b));
  assert.notEqual(sequence[0], c());
  assert.ok(sequence.every((n) => n >= 0 && n < 1));
});
