import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal, Plus, Search, X } from "lucide-react";
import {
  useGetMetadata, useListEmployees, getListEmployeesQueryKey,
  type Employee, type ListEmployeesParams, type ListEmployeesSort, type ListEmployeesStatus,
} from "@workspace/api-client-react";
import { PageHeader } from "@/components/shell";
import { EmptyState, ErrorState, RowsSkeleton } from "@/components/states";
import { StatusPill } from "@/components/status-pill";
import { EmployeeFormDialog } from "@/components/employee-form";
import { DeleteEmployeeDialog, EmployeeDetailSheet } from "@/components/employee-detail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { REFETCH_MS, initials, int, money, usePageTitle } from "@/lib/format";

const ALL = "__all";
const PAGE_SIZE = 25;

function Filter({ label, value, onChange, options, testid }: { label: string; value: string; onChange: (v: string) => void; options: string[]; testid: string }) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger className={`h-9 w-full sm:w-40 ${value ? "border-[hsl(var(--chart-1))] text-accent-foreground bg-accent" : ""}`} data-testid={testid}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label}</SelectItem>
        {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export default function Employees() {
  usePageTitle("Employees");
  const meta = useGetMetadata();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<ListEmployeesSort>("name");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [viewId, setViewId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<Employee | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const params: ListEmployeesParams = {
    page, pageSize: PAGE_SIZE, sort,
    ...(search && { search }), ...(country && { country }), ...(jobTitle && { jobTitle }),
    ...(department && { department }), ...(status && { status: status as ListEmployeesStatus }),
  };
  const list = useListEmployees(params, { query: { refetchInterval: REFETCH_MS, placeholderData: (p) => p, queryKey: getListEmployeesQueryKey(params) } });
  const data = list.data;
  const filtered = !!(search || country || jobTitle || department || status);
  const set = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };

  useEffect(() => {
    if (data && data.totalPages > 0 && page > data.totalPages) setPage(data.totalPages);
  }, [data, page]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (e: Employee) => { setEditing(e); setFormOpen(true); };
  const clear = () => { setSearchInput(""); setSearch(""); setCountry(""); setJobTitle(""); setDepartment(""); setStatus(""); setPage(1); };

  return (
    <>
      <PageHeader kicker="Directory" title="Employees">
        <Button onClick={openAdd} className="bg-[hsl(var(--chart-1))] hover:bg-[hsl(var(--chart-1))]/90 text-white" data-testid="button-add-employee">
          <Plus className="h-4 w-4 mr-1.5" /> Add employee
        </Button>
      </PageHeader>

      <div className="rounded-lg border bg-card p-3 flex flex-col lg:flex-row gap-2 mb-4 rise">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} maxLength={100} placeholder="Search name, email, code, title" className="pl-9 h-9" data-testid="input-search" />
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 flex-wrap">
          <Filter label="countries" value={country} onChange={set(setCountry)} options={meta.data?.countries.map((c) => c.name) ?? []} testid="select-filter-country" />
          <Filter label="job titles" value={jobTitle} onChange={set(setJobTitle)} options={meta.data?.jobTitles ?? []} testid="select-filter-jobTitle" />
          <Filter label="departments" value={department} onChange={set(setDepartment)} options={meta.data?.departments ?? []} testid="select-filter-department" />
          <Filter label="statuses" value={status} onChange={set(setStatus)} options={meta.data?.statuses ?? ["Active", "On leave", "Inactive"]} testid="select-filter-status" />
          <Select value={sort} onValueChange={(v) => { setSort(v as ListEmployeesSort); setPage(1); }}>
            <SelectTrigger className="h-9 w-full sm:w-40" data-testid="select-sort"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name A to Z</SelectItem>
              <SelectItem value="salaryDesc">Salary high to low (USD)</SelectItem>
              <SelectItem value="salaryAsc">Salary low to high (USD)</SelectItem>
              <SelectItem value="newest">Newest first</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2 px-1">
        <span data-testid="text-result-count">{data ? `${int(data.total)} ${filtered ? "matching" : "people"}` : "\u00a0"}{list.isFetching && !list.isLoading && " · refreshing"}</span>
        {filtered && <button onClick={clear} className="inline-flex items-center gap-1 hover:text-foreground" data-testid="button-clear-filters"><X className="h-3 w-3" />Clear filters</button>}
      </div>

      {list.isLoading ? <RowsSkeleton rows={8} /> : list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} title="Couldn't load employees" />
      ) : data && data.items.length === 0 ? (
        filtered
          ? <EmptyState title="Nobody matches" body="Try a broader search or remove a filter." action={<Button variant="outline" size="sm" onClick={clear}>Clear filters</Button>} />
          : <EmptyState title="The directory is empty" body="Add someone to begin tracking compensation." action={<Button size="sm" onClick={openAdd}>Add employee</Button>} />
      ) : data && (
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">Employee</th>
                  <th className="text-left font-medium px-3 py-2.5 hidden md:table-cell">Role</th>
                  <th className="text-left font-medium px-3 py-2.5 hidden sm:table-cell">Country</th>
                  <th className="text-right font-medium px-3 py-2.5">Annual gross (local)</th>
                  <th className="text-left font-medium px-3 py-2.5 hidden lg:table-cell">Status</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className={`divide-y transition-opacity ${list.isPlaceholderData ? "opacity-50" : ""}`}>
                {data.items.map((e) => (
                  <tr key={e.id} className="group hover:bg-accent/40 cursor-pointer transition-colors" onClick={() => setViewId(e.id)} data-testid={`row-employee-${e.id}`}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-secondary grid place-items-center text-xs font-semibold group-hover:bg-primary group-hover:text-primary-foreground transition-colors">{initials(e.fullName)}</div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{e.fullName}</p>
                          <p className="text-xs text-muted-foreground truncate"><span className="num">{e.employeeCode}</span> · {e.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 hidden md:table-cell"><p>{e.jobTitle}</p><p className="text-xs text-muted-foreground">{e.department}</p></td>
                    <td className="px-3 py-2.5 hidden sm:table-cell">{e.country}</td>
                    <td className="px-3 py-2.5 text-right num whitespace-nowrap" data-testid={`text-salary-${e.id}`}>{money(e.salary, e.currency)}<span className="ml-1.5 text-[10px] text-muted-foreground">{e.currency}</span></td>
                    <td className="px-3 py-2.5 hidden lg:table-cell"><StatusPill status={e.status} /></td>
                    <td className="pr-3" onClick={(ev) => ev.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${e.fullName}`} data-testid={`button-actions-${e.id}`}><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setViewId(e.id)} data-testid={`menu-view-${e.id}`}>View</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(e)} data-testid={`menu-edit-${e.id}`}>Edit</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(e)} data-testid={`menu-delete-${e.id}`}>Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 border-t text-xs text-muted-foreground">
            <span className="num">{int((data.page - 1) * data.pageSize + 1)}-{int(Math.min(data.page * data.pageSize, data.total))} of {int(data.total)}</span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page" data-testid="button-prev-page"><ChevronLeft className="h-4 w-4" /></Button>
              <span className="num px-2" data-testid="text-page">{data.page} / {Math.max(1, data.totalPages)}</span>
              <Button variant="ghost" size="icon" className="h-8 w-8" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page" data-testid="button-next-page"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground mt-3">Salaries shown in each employee's local currency, determined by country. Salary sorting uses fixed USD equivalents. Synthetic demo data.</p>

      <EmployeeFormDialog open={formOpen} onOpenChange={setFormOpen} employee={editing} />
      <EmployeeDetailSheet id={viewId} onClose={() => setViewId(null)} onEdit={(e) => { setViewId(null); openEdit(e); }} />
      <DeleteEmployeeDialog employee={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}
