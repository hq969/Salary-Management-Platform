import { chromium, type Page } from "playwright";
import { mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Demonstration recorder, not an assertion-based test or production-data tool. */
const output = fileURLToPath(new URL("../../generated-artifacts/", import.meta.url));
const baseURL = process.env.DEMO_BASE_URL ?? "http://localhost:80";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/repl/tools/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  baseURL, viewport: { width: 1440, height: 960 },
  recordVideo: { dir: `${output}/video`, size: { width: 1440, height: 960 } },
});
const page = await context.newPage();
let temporaryId: number | undefined;
async function caption(text: string, pauseMs = 2200) {
  await page.evaluate(`(() => {
    let e = document.getElementById("demo-caption");
    if (!e) { e = document.createElement("div"); e.id = "demo-caption"; document.body.appendChild(e); }
    e.style.cssText = "position:fixed;bottom:18px;left:50%;transform:translateX(-50%);max-width:85%;padding:14px 24px;border-radius:8px;background:#172033;color:#fff;font:500 18px sans-serif;z-index:2147483647;pointer-events:none;box-shadow:0 4px 30px #0004;text-align:center";
    e.textContent = ${JSON.stringify(text)};
  })();`);
  await page.waitForTimeout(pauseMs);
}
async function pick(page: Page, id: string, name: string | RegExp) {
  await page.getByTestId(id).click();
  await page.getByRole("option", { name, exact: typeof name === "string" }).click();
}
try {
  await page.goto("/");
  await page.getByText("10,000", { exact: true }).first().waitFor();
  await caption("Salarywise — compensation management for 10,000 people", 3500);
  await caption("Real PostgreSQL data. Global payroll uses disclosed, fixed USD equivalents.", 3500);

  await page.getByRole("link", { name: "Employees", exact: true }).click();
  await page.getByTestId("input-search").waitFor();
  await caption("Search, filter, and manage employees without loading the whole directory.");
  await page.getByTestId("input-search").fill("Olivia");
  await caption("Server-side search narrows the directory.", 2000);
  await page.getByTestId("input-search").fill("");
  await page.getByTestId("button-add-employee").click();
  await page.getByTestId("input-fullName").fill("Demo Walkthrough");
  await page.getByTestId("input-email").fill(`demo.walkthrough.${Date.now()}@salarywise.example`);
  await pick(page, "select-jobTitle", "Software Engineer");
  await pick(page, "select-department", "Engineering");
  await pick(page, "select-country", /^India/);
  await page.getByTestId("input-salary").fill("2400000");
  await page.getByTestId("input-startDate").fill("2026-01-15");
  await caption("Add an employee. India determines INR; salary is annual gross.", 3000);
  const [created] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/employees") && r.request().method() === "POST"),
    page.getByTestId("button-save-employee").click(),
  ]);
  if (!created.ok()) throw new Error(`Demo create failed (${created.status()})`);
  temporaryId = (await created.json()).id;
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByTestId("input-search").fill("Demo Walkthrough");
  await page.getByTestId(`row-employee-${temporaryId}`).click();
  await page.getByTestId("button-edit-employee").waitFor();
  await caption("View the saved record, then edit its compensation.", 2500);
  await page.getByTestId("button-edit-employee").click();
  await page.getByTestId("input-salary").fill("2600000");
  await caption("Update annual salary to INR 2,600,000.", 2000);
  const [updated] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith(`/api/employees/${temporaryId}`) && r.request().method() === "PUT"),
    page.getByTestId("button-save-employee").click(),
  ]);
  if (!updated.ok()) throw new Error(`Demo update failed (${updated.status()})`);
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("link", { name: "Insights", exact: true }).click();
  await pick(page, "select-insight-country", /^India/);
  await caption("Country insights show minimum, maximum, average, median, and payroll in INR.", 4000);
  await pick(page, "select-insight-jobTitle", "Software Engineer");
  await caption("Combine country and job title for a precise salary cohort.", 4000);
  await page.mouse.wheel(0, 430);
  await caption("Distribution and grouped statistics are computed by SQL, not mock data.", 3000);
  await page.mouse.wheel(0, -1000);
  await page.getByRole("link", { name: "Employees", exact: true }).click();
  await page.getByTestId("input-search").fill("Demo Walkthrough");
  await page.getByTestId(`row-employee-${temporaryId}`).click();
  await page.getByTestId("button-delete-employee").click();
  await caption("Delete requires confirmation naming the employee.", 2500);
  const [deleted] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith(`/api/employees/${temporaryId}`) && r.request().method() === "DELETE"),
    page.getByTestId("button-confirm-delete").click(),
  ]);
  if (!deleted.ok()) throw new Error(`Demo delete failed (${deleted.status()})`);
  temporaryId = undefined;
  await page.getByRole("alertdialog").waitFor({ state: "hidden" });
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await caption("Changes refresh directory and insights. Every mutation records an activity entry.", 3500);
  await page.mouse.wheel(0, 530);
  await caption("Salarywise — full-stack assessment demo with synthetic data.", 3500);
} finally {
  if (temporaryId) await context.request.delete(`/api/employees/${temporaryId}`).catch(() => undefined);
  await context.close();
  const videoPath = await page.video()?.path();
  await browser.close();
  if (videoPath) {
    execFileSync("ffmpeg", ["-y", "-i", videoPath, "-c:v", "libx264", "-preset", "fast", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${output}/salarywise-demo.mp4`], { stdio: "ignore" });
    process.stdout.write(`Demo video: ${output}/salarywise-demo.mp4\n`);
  }
}
