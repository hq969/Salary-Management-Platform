# Video demo walkthrough

## Re-record

Start both application workflows, then run:

```sh
pnpm --filter @workspace/scripts exec playwright install ffmpeg
pnpm --filter @workspace/scripts run demo
```

The recorder uses the local shared proxy at `http://localhost:80`, system Chromium, and Playwright's video recording. Set `DEMO_BASE_URL` for another demo host; set `CHROMIUM_PATH` if Chromium is installed elsewhere. Never point this script at real employee data.

The MP4 output is `generated-artifacts/salarywise-demo.mp4`; the intermediate WebM stays in the ignored generated-artifacts folder. The recording has on-screen explanatory captions and no narration.

## Story

1. **Overview** — 10,000 people, country/department footprint, annual USD-normalized payroll.
2. **Directory** — bounded pages, search and employee records with local-currency salaries.
3. **Add** — create a synthetic demo employee with India/INR salary.
4. **View and edit** — open their record, update salary, save through the UI.
5. **Insights** — select India, then Software Engineer; show cohort salary statistics.
6. **Delete** — named destructive confirmation removes only the temporary demonstration employee.
7. **Return to overview** — real change history reflects the demonstration.

The script attempts to delete its temporary synthetic record in a `finally` cleanup if recording is interrupted. It never resets or clears the dataset.
