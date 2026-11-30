import type { ReactNode } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage } from "@/lib/format";

export function ErrorState({ error, onRetry, title = "Couldn't load this" }: { error: unknown; onRetry: () => void; title?: string }) {
  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 flex flex-col sm:flex-row sm:items-center gap-4" data-testid="state-error">
      <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{apiErrorMessage(error)}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} data-testid="button-retry">
        <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Retry
      </Button>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed p-10 text-center" data-testid="state-empty">
      <div className="mx-auto mb-4 h-10 w-24 rounded border-2 border-dashed border-[hsl(var(--chart-1))]/50 rotate-[-4deg] grid place-items-center text-[10px] font-bold tracking-[.2em] text-[hsl(var(--chart-1))] uppercase">
        Nil
      </div>
      <p className="font-display text-xl">{title}</p>
      <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2" data-testid="state-loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-11 w-full" style={{ opacity: 1 - i * 0.12 }} />
      ))}
    </div>
  );
}

export function FxNote({ note }: { note?: string }) {
  if (!note) return null;
  return (
    <p className="text-xs text-muted-foreground border-l-2 border-[hsl(var(--chart-1))] pl-3 leading-relaxed" data-testid="text-fx-note">
      {note} All employment statuses (Active, On leave, Inactive) are included in salary metrics.
    </p>
  );
}
