import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Filter as FilterIcon, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { SortHead } from "@/components/sort-head";
import { api, countryName, flag, number, query, relative, type Filter, type Page, type RequestRow, type Sort, type State } from "@/lib/api";
import { cn } from "@/lib/utils";

export function statusTone(status: number) {
  if (status >= 500) return "border-destructive/40 bg-destructive/10 text-destructive";
  if (status >= 400) return "border-warning/40 bg-warning/10 text-warning";
  if (status >= 300) return "border-chart-1/40 bg-chart-1/10 text-chart-1";
  return "border-success/40 bg-success/10 text-success";
}

const FIELD_FILTERS: Record<string, string> = {
  clientRequestHTTPHost: "host", clientRequestPath: "path", clientIP: "ip", clientCountryName: "country",
  edgeResponseStatus: "status", clientRequestHTTPMethodName: "method", clientASNDescription: "asn_name",
  userAgentBrowser: "browser", userAgentOS: "os", clientDeviceType: "device", coloCode: "colo",
  cacheStatus: "cache", clientRefererHost: "ref_host", verifiedBotCategory: "bot",
};

export function Requests({ state, update, addFilter, version }: {
  state: State; update: (p: Partial<State>) => void; addFilter: (f: Filter) => void; version: number;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<RequestRow>>();
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<RequestRow | null>(null);
  const [search, setSearch] = useState(state.search);
  const [sort, setSort] = useState<Sort>({ key: "time", dir: "desc" });
  const key = query(state, { sort: sort.key, dir: sort.dir });

  useEffect(() => setPage(1), [key]);
  useEffect(() => {
    let live = true;
    api<Page<RequestRow>>(`/api/requests?${query(state, { page, sort: sort.key, dir: sort.dir })}`)
      .then((result) => live && (setData(result), setError("")))
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [key, page, version]);
  useEffect(() => {
    const timer = setTimeout(() => search !== state.search && update({ search }), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search path, IP, user agent, network…" className="h-9 pl-9" />
        </div>
        <span className="text-sm text-muted-foreground tabular">{data ? `${number(data.total)} requests` : "Loading…"}</span>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHead id="time" sort={sort} setSort={setSort} className="w-40">Time</SortHead>
              <SortHead id="status" sort={sort} setSort={setSort} className="w-20">Status</SortHead>
              <SortHead id="path" sort={sort} setSort={setSort} initial="asc">Request</SortHead>
              <SortHead id="ip" sort={sort} setSort={setSort} initial="asc" className="hidden md:table-cell">IP</SortHead>
              <SortHead id="network" sort={sort} setSort={setSort} initial="asc" className="hidden lg:table-cell">Network</SortHead>
              <SortHead id="client" sort={sort} setSort={setSort} initial="asc" className="hidden xl:table-cell">Client</SortHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.rows.map((row) => (
              <TableRow key={row.rayName} className="cursor-pointer" onClick={() => setSelected(row)}>
                <TableCell className="text-muted-foreground tabular" title={new Date(row.datetime).toLocaleString()}>
                  <div className="text-foreground">{new Date(row.datetime).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</div>
                  <div className="text-xs">{relative(row.datetime)}</div>
                </TableCell>
                <TableCell><Badge variant="outline" className={cn("font-mono", statusTone(row.edgeResponseStatus))}>{row.edgeResponseStatus}</Badge></TableCell>
                <TableCell className="max-w-[28rem]">
                  <div className="truncate font-mono text-xs"><span className="text-muted-foreground">{String(row.clientRequestHTTPMethodName)}</span> {row.clientRequestPath}{row.clientRequestQuery ? String(row.clientRequestQuery) : ""}</div>
                  <div className="truncate text-xs text-muted-foreground">{row.clientRequestHTTPHost}{row.clientRefererHost ? ` ← ${row.clientRefererHost}` : ""}</div>
                </TableCell>
                <TableCell className="hidden font-mono text-xs md:table-cell">
                  <span className="mr-1.5" title={countryName(row.clientCountryName)}>{flag(row.clientCountryName)}</span>{row.clientIP}
                </TableCell>
                <TableCell className="hidden max-w-56 truncate text-xs text-muted-foreground lg:table-cell">{String(row.clientASNDescription ?? "")}</TableCell>
                <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">
                  {[row.userAgentBrowser, row.userAgentOS, row.clientDeviceType].filter(Boolean).join(" · ")}
                  {row.verifiedBotCategory ? <Badge variant="secondary" className="ml-2">{String(row.verifiedBotCategory)}</Badge> : null}
                </TableCell>
              </TableRow>
            ))}
            {data && !data.rows.length && (
              <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No requests match these filters.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span className="tabular">Page {page} of {number(pages)}</span>
        <Button variant="outline" size="icon" className="size-8" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
        <Button variant="outline" size="icon" className="size-8" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
      </div>

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
          {selected && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle className="flex items-center gap-2 font-mono text-sm">
                  <Badge variant="outline" className={statusTone(selected.edgeResponseStatus)}>{selected.edgeResponseStatus}</Badge>
                  <span className="truncate">{String(selected.clientRequestHTTPMethodName)} {selected.clientRequestPath}</span>
                </SheetTitle>
                <SheetDescription>{selected.clientRequestHTTPHost} · {new Date(selected.datetime).toLocaleString()} · Ray {selected.rayName}</SheetDescription>
              </SheetHeader>
              <dl className="divide-y text-sm">
                {Object.entries(selected)
                  .filter(([, value]) => value !== "" && value !== null && !(Array.isArray(value) && !value.length) && value !== "00000000-0000-0000-0000-000000000000")
                  .sort(([a], [b]) => (a in FIELD_FILTERS ? 0 : 1) - (b in FIELD_FILTERS ? 0 : 1) || a.localeCompare(b))
                  .map(([field, value]) => (
                    <div key={field} className="group grid grid-cols-[11rem_1fr_auto] items-start gap-3 px-4 py-2">
                      <dt className="truncate text-xs text-muted-foreground" title={field}>{field}</dt>
                      <dd className="break-all font-mono text-xs">{typeof value === "object" ? JSON.stringify(value) : String(value)}</dd>
                      {FIELD_FILTERS[field] ? (
                        <button
                          className="text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground"
                          title="Filter by this value"
                          onClick={() => { addFilter({ key: FIELD_FILTERS[field], value: String(value) }); setSelected(null); }}
                        ><FilterIcon className="size-3.5" /></button>
                      ) : <span />}
                    </div>
                  ))}
              </dl>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
