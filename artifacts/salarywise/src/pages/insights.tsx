import { useState } from "react";
import { useGetMetadata, useGetSalaryInsights, getGetSalaryInsightsQueryKey, type GetSalaryInsightsParams, type SalaryGroup } from "@workspace/api-client-react";
import { PageHeader } from "@/components/shell";
import { EmptyState, ErrorState, FxNote } from "@/components/states";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { REFETCH_MS, int, money, usePageTitle } from "@/lib/format";

const ALL = "__all";

function GroupTable({ title, groups, onPick }: { title: string; groups: SalaryGroup[]; onPick: (n: string) => void }) {
  const sorted = [...groups].sort((a, b) => b.average - a.average);
  const max = Math.max(1, ...sorted.map((g) => g.maximum));
  return (
    <section className="rounded-lg border bg-card overflow-hidden rise">
      <h2 className="font-display text-xl px-5 pt-4 pb-3">{title}</h2>
      {sorted.length === 0 ? <p className="px-5 pb-5 text-sm text-muted-foreground">No data.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-muted-foreground bg-muted/60">
              <tr><th className="text-left px-5 py-2 font-medium">Name</th><th className="text-right px-3 font-medium">n</th><th className="px-3 font-medium text-left w-[38%] hidden sm:table-cell">Range, min to max</th><th className="text-right px-5 font-medium">Average</th></tr>
            </thead>
            <tbody className="divide-y">
              {sorted.map((g) => (
                <tr key={g.name} className="hover:bg-accent/40 cursor-pointer" onClick={() => onPick(g.name)} data-testid={`row-insight-${g.name}`}>
                  <td className="px-5 py-2">{g.name}</td>
                  <td className="px-3 text-right num text-muted-foreground">{int(g.count)}</td>
                  <td className="px-3 hidden sm:table-cell">
                    <div className="relative h-2 rounded-full bg-muted">
                      <div className="absolute h-full rounded-full bg-[hsl(var(--chart-2))]/30" style={{ left: `${(g.minimum / max) * 100}%`, width: `${Math.max(1, ((g.maximum - g.minimum) / max) * 100)}%` }} />
                      <div className="absolute -top-0.5 h-3 w-1 rounded bg-[hsl(var(--chart-1))]" style={{ left: `${(g.average / max) * 100}%` }} />
                    </div>
                  </td>
                  <td className="px-5 text-right num whitespace-nowrap">{money(g.average, g.currency, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Insights() {
  usePageTitle("Insights");
  const meta = useGetMetadata();
  const [country, setCountry] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const params: GetSalaryInsightsParams = { ...(country && { country }), ...(jobTitle && { jobTitle }) };
  const q = useGetSalaryInsights(params, { query: { refetchInterval: REFETCH_MS, placeholderData: (p) => p, queryKey: getGetSalaryInsightsQueryKey(params) } });
  const d = q.data;
  const maxBucket = Math.max(1, ...(d?.distribution.map((b) => b.count) ?? [1]));
  const scope = [jobTitle || "All roles", country || "all countries"].join(" in ");
  const cur = d?.currency ?? "USD";

  return (
    <>
      <PageHeader kicker="Benchmarks" title="Salary insights">
        <Select value={country || ALL} onValueChange={(v) => setCountry(v === ALL ? "" : v)}>
          <SelectTrigger className="w-44" data-testid="select-insight-country"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All countries (USD)</SelectItem>{meta.data?.countries.map((c) => <SelectItem key={c.code} value={c.name}>{c.name} ({c.currency})</SelectItem>)}</SelectContent>
        </Select>
        <Select value={jobTitle || ALL} onValueChange={(v) => setJobTitle(v === ALL ? "" : v)}>
          <SelectTrigger className="w-48" data-testid="select-insight-jobTitle"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All job titles</SelectItem>{meta.data?.jobTitles.map((j) => <SelectItem key={j} value={j}>{j}</SelectItem>)}</SelectContent>
        </Select>
      </PageHeader>

      {q.isLoading ? <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-64" /></div> : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} title="Couldn't load insights" />
      ) : d && (
        <div className={`transition-opacity ${q.isPlaceholderData ? "opacity-60" : ""}`}>
          <section className="rounded-lg bg-primary text-primary-foreground p-6 sm:p-8 rise relative overflow-hidden">
            <p className="text-sm opacity-75" data-testid="text-insight-scope">{scope} · {int(d.count)} people · figures in <b className="num">{cur}</b>{!country && " (normalized)"}</p>
            {d.count === 0 ? <p className="font-display text-3xl mt-3">No one in this slice yet.</p> : (
              <>
                <div className="mt-4 flex flex-wrap items-end gap-x-10 gap-y-4">
                  <div><p className="text-[11px] uppercase tracking-[.2em] opacity-70">Median</p><p className="num text-4xl sm:text-5xl text-[hsl(var(--chart-1))]" data-testid="text-insight-median">{money(d.median, cur)}</p></div>
                  <div><p className="text-[11px] uppercase tracking-[.2em] opacity-70">Average</p><p className="num text-2xl" data-testid="text-insight-average">{money(d.average, cur)}</p></div>
                  <div><p className="text-[11px] uppercase tracking-[.2em] opacity-70">Total</p><p className="num text-2xl">{money(d.total, cur, true)}</p></div>
                </div>
                <div className="mt-6 relative h-1.5 rounded-full bg-primary-foreground/15">
                  <div className="absolute -top-1 h-3.5 w-0.5 bg-[hsl(var(--chart-1))]" style={{ left: `${d.maximum > d.minimum ? ((d.median - d.minimum) / (d.maximum - d.minimum)) * 100 : 50}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs num opacity-75"><span>min {money(d.minimum, cur)}</span><span>max {money(d.maximum, cur)}</span></div>
              </>
            )}
          </section>

          {d.count === 0 ? <div className="mt-6"><EmptyState title="Nothing to benchmark" body="Pick a different country or job title combination." /></div> : (
            <>
              <section className="mt-6 rounded-lg border bg-card p-5 rise">
                <h2 className="font-display text-xl mb-4">Distribution</h2>
                <div className="flex items-end gap-1.5 h-44">
                  {d.distribution.map((b, i) => (
                    <div key={b.label} className="group flex-1 flex flex-col items-center justify-end h-full" data-testid={`bar-dist-${i}`} title={`${b.label}: ${b.count} people`}>
                      <span className="text-[10px] num text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">{b.count}</span>
                      <div className="w-full rounded-t bg-[hsl(var(--chart-2))] group-hover:bg-[hsl(var(--chart-1))] transition-colors origin-bottom" style={{ height: `${(b.count / maxBucket) * 100}%`, minHeight: b.count ? 2 : 0 }} />
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 mt-2">{d.distribution.map((b) => <span key={b.label} className="flex-1 text-[10px] text-center text-muted-foreground num truncate">{b.label}</span>)}</div>
              </section>
              <div className="mt-6 grid lg:grid-cols-2 gap-6">
                <GroupTable title={`By country${country ? "" : " (USD)"}`} groups={d.byCountry} onPick={setCountry} />
                <GroupTable title="By job title" groups={d.byJobTitle} onPick={setJobTitle} />
              </div>
              <p className="text-xs text-muted-foreground mt-2">Click a row to narrow the slice.</p>
            </>
          )}
          <div className="mt-6"><FxNote note={d.fxNote} /></div>
        </div>
      )}
    </>
  );
}
