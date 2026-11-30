import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle } from "lucide-react";
import {
  useCreateEmployee,
  useUpdateEmployee,
  useGetMetadata,
  type Employee,
  type EmployeeInput,
} from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiErrorMessage, apiStatus, useInvalidateWorkspace } from "@/lib/format";

const STATUSES = ["Active", "On leave", "Inactive"] as const;

const schema = z.object({
  fullName: z.string().trim().min(2, "At least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email").max(254),
  jobTitle: z.string().trim().min(2, "Pick or type a job title").max(100),
  country: z.string().min(2, "Select a country"),
  department: z.string().trim().min(2, "Select a department").max(100),
  status: z.enum(STATUSES),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  salary: z
    .string()
    .trim()
    .min(1, "Required")
    .regex(/^\d+(\.\d{1,2})?$/, "Number with up to 2 decimals")
    .refine((v) => Number(v) <= 1e9, "Must be 1,000,000,000 or less"),
});
type Values = z.infer<typeof schema>;

function toValues(e?: Employee | null): Values {
  return {
    fullName: e?.fullName ?? "",
    email: e?.email ?? "",
    jobTitle: e?.jobTitle ?? "",
    country: e?.country ?? "",
    department: e?.department ?? "",
    status: (e?.status as Values["status"]) ?? "Active",
    startDate: e?.startDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    salary: e ? String(e.salary) : "",
  };
}

export function EmployeeFormDialog({
  open,
  onOpenChange,
  employee,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  employee?: Employee | null;
}) {
  const isEdit = !!employee;
  const { toast } = useToast();
  const invalidate = useInvalidateWorkspace();
  const meta = useGetMetadata();
  const create = useCreateEmployee();
  const update = useUpdateEmployee();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(employee) });

  useEffect(() => {
    if (open) {
      form.reset(toValues(employee));
      create.reset();
      update.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, employee?.id]);

  const country = form.watch("country");
  const countries = meta.data?.countries ?? [];
  const selected = useMemo(() => countries.find((c) => c.name === country), [countries, country]);
  const currencyChanged = isEdit && selected && employee && selected.currency !== employee.currency;
  const countryChanged = isEdit && employee && country !== employee.country;
  const pending = create.isPending || update.isPending;
  const mutationError = create.error ?? update.error;

  function onSubmit(v: Values) {
    const data: EmployeeInput = { ...v, salary: Math.round(Number(v.salary) * 100) / 100 };
    const handlers = {
      onSuccess: (e: Employee) => {
        invalidate();
        toast({ title: isEdit ? "Employee updated" : "Employee added", description: `${e.fullName} · ${e.employeeCode}` });
        onOpenChange(false);
      },
      onError: (err: unknown) => {
        if (apiStatus(err) === 409) form.setError("email", { message: apiErrorMessage(err, "Email already in use") });
      },
    };
    if (isEdit && employee) update.mutate({ id: employee.id, data }, handlers);
    else create.mutate({ data }, handlers);
  }

  const opts = (list: string[] | undefined, current: string) => {
    const s = new Set(list ?? []);
    if (current) s.add(current);
    return [...s];
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{isEdit ? `Edit ${employee?.fullName}` : "Add employee"}</DialogTitle>
          <DialogDescription>Salary is annual gross in the currency of the employee's country.</DialogDescription>
        </DialogHeader>
        {meta.isError ? (
          <div className="text-sm text-destructive">
            Couldn't load reference lists. <button className="underline" onClick={() => meta.refetch()} data-testid="button-retry-metadata">Retry</button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid sm:grid-cols-2 gap-4" noValidate>
              <FormField control={form.control} name="fullName" render={({ field }) => (
                <FormItem><FormLabel>Full name</FormLabel><FormControl><Input {...field} data-testid="input-fullName" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem><FormLabel>Work email</FormLabel><FormControl><Input type="email" {...field} data-testid="input-email" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="jobTitle" render={({ field }) => (
                <FormItem><FormLabel>Job title</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={meta.isLoading}>
                    <FormControl><SelectTrigger data-testid="select-jobTitle"><SelectValue placeholder={meta.isLoading ? "Loading..." : "Select"} /></SelectTrigger></FormControl>
                    <SelectContent>{opts(meta.data?.jobTitles, field.value).map((j) => <SelectItem key={j} value={j}>{j}</SelectItem>)}</SelectContent>
                  </Select><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="department" render={({ field }) => (
                <FormItem><FormLabel>Department</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={meta.isLoading}>
                    <FormControl><SelectTrigger data-testid="select-department"><SelectValue placeholder={meta.isLoading ? "Loading..." : "Select"} /></SelectTrigger></FormControl>
                    <SelectContent>{opts(meta.data?.departments, field.value).map((j) => <SelectItem key={j} value={j}>{j}</SelectItem>)}</SelectContent>
                  </Select><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="country" render={({ field }) => (
                <FormItem><FormLabel>Country</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={meta.isLoading}>
                    <FormControl><SelectTrigger data-testid="select-country"><SelectValue placeholder={meta.isLoading ? "Loading..." : "Select"} /></SelectTrigger></FormControl>
                    <SelectContent>{countries.map((c) => <SelectItem key={c.code} value={c.name}>{c.name} <span className="text-muted-foreground num text-xs ml-1">{c.currency}</span></SelectItem>)}</SelectContent>
                  </Select><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="salary" render={({ field }) => (
                <FormItem><FormLabel>Annual gross salary</FormLabel>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs num text-muted-foreground">{selected?.currency ?? "---"}</span>
                    <FormControl><Input inputMode="decimal" className="pl-12 num" {...field} data-testid="input-salary" /></FormControl>
                  </div><FormMessage /></FormItem>
              )} />
              {countryChanged && (
                <div className="sm:col-span-2 flex gap-3 rounded-md border border-[hsl(var(--chart-4))]/60 bg-[hsl(var(--chart-4))]/10 p-3 text-sm" data-testid="warning-currency">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-[hsl(32_80%_38%)]" />
                  <p>
                    {currencyChanged
                      ? <>Changing country switches the salary currency from <b className="num">{employee?.currency}</b> to <b className="num">{selected?.currency}</b>. The number is not converted; re-enter the salary in {selected?.currency}.</>
                      : <>Country changes; currency stays {employee?.currency}. Confirm the salary is still correct.</>}
                  </p>
                </div>
              )}
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem><FormLabel>Status</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger data-testid="select-status"><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="startDate" render={({ field }) => (
                <FormItem><FormLabel>Start date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-startDate" /></FormControl><FormMessage /></FormItem>
              )} />
              {mutationError && apiStatus(mutationError) !== 409 && (
                <p className="sm:col-span-2 text-sm text-destructive" data-testid="text-form-error">{apiErrorMessage(mutationError)}</p>
              )}
              <DialogFooter className="sm:col-span-2 mt-2">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={pending} data-testid="button-cancel">Cancel</Button>
                <Button type="submit" disabled={pending || meta.isLoading} data-testid="button-save-employee">
                  {pending ? "Saving..." : isEdit ? "Save changes" : "Add employee"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
