import { cn } from "@/lib/utils";

const STYLE: Record<string, string> = {
  Active: "bg-[hsl(var(--chart-3))]/12 text-[hsl(172_50%_26%)] before:bg-[hsl(var(--chart-3))]",
  "On leave": "bg-[hsl(var(--chart-4))]/15 text-[hsl(32_80%_32%)] before:bg-[hsl(var(--chart-4))]",
  Inactive: "bg-muted text-muted-foreground before:bg-muted-foreground/60",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium before:h-1.5 before:w-1.5 before:rounded-full", STYLE[status] ?? STYLE.Inactive)} data-testid={`status-${status}`}>
      {status}
    </span>
  );
}
