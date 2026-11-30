import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import { useGetActivity, useGetDashboard, getGetActivityQueryKey, getGetDashboardQueryKey, type SalaryGroup } from "@workspace/api-client-react";
import { PageHeader } from "@/components/shell";
import { EmptyState, ErrorState, FxNote } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { REFETCH_MS, int, money, usePageTitle } from "@/lib/format";

function Ledger({ title, groups, unit }: { title: string; groups: SalaryGroup[]; unit: string }) {
  const sorted = [...groups].sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...sorted.map((g) => g.total));
  return (
    <section className="rounded-lg border bg-card p-5 rise">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-display text-xl">{title}</h2>
        <span className="text-[11px] text-muted-foreground uppercase tracking-wider">{unit}</span>
      </div>
      {sorted.length === 0 ? <p className="text-sm text-muted-foreground">No data yet.</p> : (
        <ul className="space-y-2.5">
          {sorted.map((g, i) => (
            <li key={g.name} className="group grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm" data-testid={`row-group-${g.name}`}>
              <span className="truncate">{g.name}</span>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="grow h-full rounded-full bg-[hsl(var(--chart-2))] group-hover:bg-[hsl(var(--chart-1))] transition-colors" style={{ width: `${(g.total / max) * 100}%`, animationDelay: `${i * 40}ms` }} />
              </div>
              <span className="num text-xs text-right w-36">
                {money(g.total, g.currency, true)} <span className="text-muted-foreground">· {int(g.count)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Overview() {
  usePageTitle("Overview");
  const dash = useGetDashboard({ query: { refetchInterval: REFETCH_MS, queryKey: getGetDashboardQueryKey() } });
  const act = useGetActivity({ query: { refetchInterval: REFETCH_MS, queryKey: getGetActivityQueryKey() } });
  const d = dash.data;

  return (
    <>
      <PageHeader kicker="Compensation at a glance" title="Where the money goes" />
      {dash.isError ? <ErrorState error={dash.error} onRetry={() => dash.refetch()} title="Couldn't load the overview" /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 border rounded-lg bg-card overflow-hidden mb-6">
            {[
              { k: "Annual payroll", v: d && money(d.annualPayrollUsd, "USD", true), s: "USD, normalized", hero: true },
              { k: "Average salary", v: d && money(d.averageSalaryUsd, "USD"), s: "USD, normalized" },
              { k: "People", v: d && int(d.totalEmployees), s: d && `${int(d.activeEmployees)} active` },
              { k: "Footprint", v: d && `${d.countryCount} / ${d.departmentCount}`, s: "countries / departments" },
            ].map((m, i) => (
              <div key={m.k} className={`p-5 rise border-b lg:border-b-0 ${i % 2 === 0 ? "border-r" : "lg:border-r"} last:border-r-0 ${m.hero ? "bg-primary text-primary-foreground" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
                <p className={`text-[11px] uppercase tracking-[.18em] ${m.hero ? "opacity-70" : "text-muted-foreground"}`}>{m.k}</p>
                {dash.isLoading ? <Skeleton className="h-8 w-28 mt-2" /> : <p className="num text-2xl sm:text-3xl mt-1.5" data-testid={`text-metric-${i}`}>{m.v}</p>}
                <p className={`text-xs mt-1 ${m.hero ? "text-[hsl(var(--chart-1))]" : "text-muted-foreground"}`}>{m.s}</p>
              </div>
            ))}
          </div>
          {dash.isLoading ? <div className="grid lg:grid-cols-2 gap-6"><Skeleton className="h-80" /><Skeleton className="h-80" /></div> : d && (
            d.totalEmployees === 0 ? (
              <EmptyState title="No one on the books yet" body="Add your first employee to start seeing payroll by country and department." action={<Link href="/employees" className="underline text-sm" data-testid="link-empty-employees">Go to employees</Link>} />
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                <Ledger title="By country" groups={d.byCountry.map((g) => ({ ...g, currency: "USD" }))} unit="payroll, USD · headcount" />
                <Ledger title="By department" groups={d.byDepartment.map((g) => ({ ...g, currency: "USD" }))} unit="payroll, USD · headcount" />
              </div>
            )
          )}
          <div className="mt-4"><FxNote note={d?.fxNote} /></div>
        </>
      )}

      <section className="mt-10 grid lg:grid-cols-[1fr_2fr] gap-6">
        <div>
          <h2 className="font-display text-2xl">Recent changes</h2>
          <p className="text-sm text-muted-foreground mt-1">Shared log of every add, edit and delete. Refreshes every 30 seconds.</p>
          <Link href="/insights" className="inline-flex items-center gap-1 mt-4 text-sm text-[hsl(var(--chart-1))] font-medium hover:underline" data-testid="link-insights">
            Benchmark a salary <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="rounded-lg border bg-card">
          {act.isLoading && <div className="p-4 space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}</div>}
          {act.isError && <div className="p-4"><ErrorState error={act.error} onRetry={() => act.refetch()} title="Couldn't load activity" /></div>}
          {act.data && act.data.length === 0 && <p className="p-6 text-sm text-muted-foreground">No changes yet. Edits made in the directory will appear here.</p>}
          <ol className="divide-y">
            {act.data?.slice(0, 12).map((a) => (
              <li key={a.id} className="flex gap-3 px-4 py-3 text-sm" data-testid={`row-activity-${a.id}`}>
                <span className="mt-1.5 h-2 w-2 rounded-full shrink-0" style={{ background: a.action.toLowerCase().includes("delet") ? "hsl(var(--destructive))" : a.action.toLowerCase().includes("creat") || a.action.toLowerCase().includes("add") ? "hsl(var(--chart-3))" : "hsl(var(--chart-1))" }} />
                <div className="flex-1 min-w-0">
                  <p><span className="font-medium">{a.employeeName}</span> <span className="text-muted-foreground">· {a.action}</span></p>
                  <p className="text-muted-foreground text-xs truncate">{a.description}</p>
                </div>
                <time className="text-xs text-muted-foreground num whitespace-nowrap">{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</time>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
