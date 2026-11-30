import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BarChart3, LayoutGrid, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/employees", label: "Employees", icon: Users },
  { href: "/insights", label: "Insights", icon: BarChart3 },
];

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  return (
    <div className="min-h-[100dvh] md:flex">
      <aside className="md:w-60 md:min-h-[100dvh] bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:h-[100dvh] flex md:flex-col">
        <div className="px-5 py-4 md:py-6 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-md bg-sidebar-primary grid place-items-center font-display text-lg font-bold text-sidebar-primary-foreground">S</div>
          <div className="leading-tight">
            <div className="font-display text-lg font-semibold">Salarywise</div>
            <div className="text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/55">Demo workspace</div>
          </div>
        </div>
        <nav className="flex md:flex-col gap-1 px-2 md:px-3 items-center md:items-stretch ml-auto md:ml-0">
          {NAV.map((n) => {
            const active = n.href === "/" ? loc === "/" : loc.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                data-testid={`link-nav-${n.label.toLowerCase()}`}
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
                )}
              >
                <span className={cn("absolute left-0 top-2 bottom-2 w-0.5 rounded bg-sidebar-primary transition-transform hidden md:block", active ? "scale-y-100" : "scale-y-0")} />
                <n.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden md:block mt-auto p-5 text-[11px] leading-relaxed text-sidebar-foreground/55 border-t border-sidebar-border">
          Synthetic demo data. No sign-in is enabled in this demo; anyone with the link can view and edit records.
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <div className="md:hidden bg-[hsl(var(--accent))] text-accent-foreground text-[11px] px-4 py-1.5">Synthetic demo data · no authentication enabled</div>
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-6 sm:py-10">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <header className="rise flex flex-col sm:flex-row sm:items-end gap-4 justify-between mb-8">
      <div>
        <p className="text-[11px] uppercase tracking-[.2em] text-[hsl(var(--chart-1))] font-semibold">{kicker}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">{title}</h1>
      </div>
      {children && <div className="flex gap-2 flex-wrap">{children}</div>}
    </header>
  );
}
