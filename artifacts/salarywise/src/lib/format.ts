import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

export const REFETCH_MS = 30_000;

export function money(value: number, currency: string, compact = false) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 0,
    }).format(value);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString("en-US")}`;
  }
}

export function int(n: number) {
  return n.toLocaleString("en-US");
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function apiErrorMessage(err: unknown, fallback = "Something went wrong.") {
  const e = err as { data?: { error?: string }; message?: string } | null;
  return e?.data?.error || e?.message || fallback;
}

export function apiStatus(err: unknown): number | undefined {
  return (err as { status?: number } | null)?.status;
}

const AFFECTED = ["/api/employees", "/api/dashboard", "/api/insights", "/api/activity"];

export function useInvalidateWorkspace() {
  const qc = useQueryClient();
  return () =>
    qc.invalidateQueries({
      predicate: (q) => {
        const k = q.queryKey[0];
        return typeof k === "string" && AFFECTED.some((p) => k.startsWith(p));
      },
    });
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Salarywise`;
  }, [title]);
}
