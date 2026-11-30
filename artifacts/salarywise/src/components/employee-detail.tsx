import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useDeleteEmployee, useGetEmployee, getGetEmployeeQueryKey, type Employee } from "@workspace/api-client-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states";
import { StatusPill } from "@/components/status-pill";
import { useToast } from "@/hooks/use-toast";
import { apiErrorMessage, initials, money, useInvalidateWorkspace } from "@/lib/format";

export function DeleteEmployeeDialog({ employee, onClose, onDeleted }: { employee: Employee | null; onClose: () => void; onDeleted?: () => void }) {
  const del = useDeleteEmployee();
  const invalidate = useInvalidateWorkspace();
  const { toast } = useToast();
  return (
    <AlertDialog open={!!employee} onOpenChange={(o) => { if (!o && !del.isPending) { del.reset(); onClose(); } }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-2xl">Delete {employee?.fullName}?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes {employee?.fullName} ({employee?.employeeCode}) and their salary from every total, average and insight. It can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {del.error && <p className="text-sm text-destructive">{apiErrorMessage(del.error)}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={del.isPending} data-testid="button-cancel-delete">Keep</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={del.isPending}
            data-testid="button-confirm-delete"
            onClick={(e) => {
              e.preventDefault();
              if (!employee) return;
              del.mutate({ id: employee.id }, {
                onSuccess: () => {
                  invalidate();
                  toast({ title: "Employee deleted", description: employee.fullName });
                  onDeleted?.();
                  onClose();
                },
              });
            }}
          >
            {del.isPending ? "Deleting..." : `Delete ${employee?.fullName?.split(" ")[0] ?? ""}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function EmployeeDetailSheet({ id, onClose, onEdit }: { id: number | null; onClose: () => void; onEdit: (e: Employee) => void }) {
  const q = useGetEmployee(id ?? 0, { query: { enabled: !!id, queryKey: getGetEmployeeQueryKey(id ?? 0) } });
  const [toDelete, setToDelete] = useState<Employee | null>(null);
  const e = q.data;
  return (
    <>
      <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="sr-only"><SheetTitle>Employee</SheetTitle><SheetDescription>Employee record</SheetDescription></SheetHeader>
          {q.isLoading && <div className="space-y-4 pt-6"><Skeleton className="h-14 w-14 rounded-full" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-24" /><Skeleton className="h-40" /></div>}
          {q.isError && <div className="pt-8"><ErrorState error={q.error} onRetry={() => q.refetch()} title="Couldn't load employee" /></div>}
          {e && (
            <div className="pt-4 rise" data-testid="panel-employee-detail">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-primary text-primary-foreground grid place-items-center font-display text-xl">{initials(e.fullName)}</div>
                <div>
                  <h2 className="font-display text-2xl leading-tight" data-testid="text-employee-name">{e.fullName}</h2>
                  <p className="text-sm text-muted-foreground">{e.jobTitle} · {e.department}</p>
                </div>
              </div>
              <div className="mt-6 rounded-lg bg-primary text-primary-foreground p-5 relative overflow-hidden">
                <p className="text-[11px] uppercase tracking-[.2em] opacity-70">Annual gross</p>
                <p className="num text-3xl mt-1" data-testid="text-employee-salary">{money(e.salary, e.currency)}</p>
                <p className="text-xs opacity-70 mt-1">Local currency: {e.currency}, set by country ({e.country})</p>
                <div className="absolute -right-6 -bottom-8 h-28 w-28 rounded-full border-[10px] border-[hsl(var(--chart-1))]/70" />
              </div>
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                <dt className="text-muted-foreground">Code</dt><dd className="num">{e.employeeCode}</dd>
                <dt className="text-muted-foreground">Email</dt><dd className="break-all">{e.email}</dd>
                <dt className="text-muted-foreground">Status</dt><dd><StatusPill status={e.status} /></dd>
                <dt className="text-muted-foreground">Started</dt><dd className="num">{e.startDate}</dd>
                <dt className="text-muted-foreground">Updated</dt><dd className="num">{new Date(e.updatedAt).toLocaleString()}</dd>
              </dl>
              <div className="mt-8 flex gap-2">
                <Button className="flex-1" onClick={() => onEdit(e)} data-testid="button-edit-employee"><Pencil className="h-4 w-4 mr-2" />Edit</Button>
                <Button variant="outline" className="text-destructive" onClick={() => setToDelete(e)} data-testid="button-delete-employee"><Trash2 className="h-4 w-4 mr-2" />Delete</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
      <DeleteEmployeeDialog employee={toDelete} onClose={() => setToDelete(null)} onDeleted={onClose} />
    </>
  );
}
