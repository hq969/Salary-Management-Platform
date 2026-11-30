import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEmployeeInput } from "./employee-input";
import { parseInput, HttpError } from "./http-error";
import { ListEmployeesQueryParams, GetEmployeeParams, GetSalaryInsightsQueryParams } from "@workspace/api-zod";

const valid = {
  fullName: "Asha Patel", email: "asha@example.com", jobTitle: "Software Engineer",
  country: "India", salary: 2400000.25, department: "Engineering",
  status: "Active", startDate: "2024-02-29",
};
test("employee input normalizes whitespace and case while preserving date-only semantics", () => {
  const parsed = parseEmployeeInput({ ...valid, fullName: " Asha Patel ", email: " ASHA@EXAMPLE.COM " });
  assert.equal(parsed.fullName, "Asha Patel");
  assert.equal(parsed.email, "asha@example.com");
  assert.equal(parsed.startDate, "2024-02-29");
  assert.equal(parsed.salary, 2400000.25);
});
test("server-owned fields cannot be overwritten by a request", () => {
  const parsed = parseEmployeeInput({ ...valid, id: 1, seedKey: 1, currency: "USD", createdAt: "now" });
  assert.equal("id" in parsed, false);
  assert.equal("seedKey" in parsed, false);
  assert.equal("currency" in parsed, false);
});
test("all required employee fields are enforced", () => {
  for (const key of Object.keys(valid)) {
    const data = { ...valid } as Record<string, unknown>;
    delete data[key];
    assert.throws(() => parseEmployeeInput(data), HttpError, key);
  }
});
test("blank, short and oversized textual values are rejected after normalization", () => {
  for (const fullName of ["", " ", "A", "A".repeat(121)]) {
    assert.throws(() => parseEmployeeInput({ ...valid, fullName }), HttpError);
  }
  for (const field of ["jobTitle", "department"]) {
    assert.throws(() => parseEmployeeInput({ ...valid, [field]: " " }), HttpError);
    assert.throws(() => parseEmployeeInput({ ...valid, [field]: "A".repeat(101) }), HttpError);
  }
});
test("salary validation enforces numeric input, bounds and two decimal places", () => {
  for (const salary of [-1, 1e9 + 1, 1.001, Infinity, NaN, "12000", null]) {
    assert.throws(() => parseEmployeeInput({ ...valid, salary }), HttpError);
  }
  for (const salary of [0, 0.01, 1e9]) assert.equal(parseEmployeeInput({ ...valid, salary }).salary, salary);
});
test("country and employment status use controlled values", () => {
  assert.throws(() => parseEmployeeInput({ ...valid, country: "Atlantis" }), /country/);
  assert.throws(() => parseEmployeeInput({ ...valid, status: "Retired" }), HttpError);
  for (const status of ["Active", "On leave", "Inactive"]) {
    assert.equal(parseEmployeeInput({ ...valid, status }).status, status);
  }
});
test("invalid emails and malformed request bodies fail explicitly", () => {
  for (const email of ["x", "", "bad@", "with spaces@example.com"]) assert.throws(() => parseEmployeeInput({ ...valid, email }), HttpError);
  for (const body of [null, undefined, [], "employee", 10]) assert.throws(() => parseEmployeeInput(body), HttpError);
});
test("date input does not accept overflow dates, timestamps, or numeric epochs", () => {
  for (const startDate of ["2025-02-29", "2024-02-30", "2024-01-01T00:00:00Z", 0, "1800-01-01"]) {
    assert.throws(() => parseEmployeeInput({ ...valid, startDate }), HttpError);
  }
});
test("employee paging validates bounds, sort allowlist and search length", () => {
  const params = parseInput(ListEmployeesQueryParams, { page: "2", pageSize: "25", sort: "salaryDesc" });
  assert.equal(params.page, 2);
  assert.equal(params.pageSize, 25);
  for (const query of [{ page: 0 }, { page: 1.2 }, { pageSize: 101 }, { sort: "DROP TABLE" }, { search: "x".repeat(101) }]) {
    assert.throws(() => parseInput(ListEmployeesQueryParams, query), HttpError);
  }
});
test("path IDs reject negative, fractional and non-numeric values", () => {
  assert.equal(parseInput(GetEmployeeParams, { id: "42" }).id, 42);
  for (const id of ["x", "-1", "0", "1.5"]) assert.throws(() => parseInput(GetEmployeeParams, { id }), HttpError);
});
test("salary insights accept independent and combined country and job filters", () => {
  assert.deepEqual(parseInput(GetSalaryInsightsQueryParams, {}), {});
  assert.deepEqual(parseInput(GetSalaryInsightsQueryParams, { country: "India", jobTitle: "Software Engineer" }), { country: "India", jobTitle: "Software Engineer" });
});
