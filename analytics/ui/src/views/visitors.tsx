import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { IpSheet, VerdictBadge } from "@/components/ip-sheet";
import { SortHead } from "@/components/sort-head";
import { api, countryName, flag, number, query, relative, type Page, type Sort, type State, type Visitor } from "@/lib/api";
import { cn } from "@/lib/utils";

export function Visitors({ state, openIp, version }: { state: State; openIp: (ip: string) => void; version: number }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<Visitor>>();
  const [sort, setSort] = useState<Sort>({ key: "requests", dir: "desc" });
  const [ip, setIp] = useState<string | null>(null);
  const key = query(state, { sort: sort.key, dir: sort.dir });
  useEffect(() => setPage(1), [key]);
  useEffect(() => {
    let live = true;
    api<Page<Visitor>>(`/api/visitors?${query(state, { page, sort: sort.key, dir: sort.dir })}`).then((r) => live && setData(r));
    return () => { live = false; };
  }, [key, page, version]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{data ? `${number(data.total)} distinct IPs, Click a column to sort, or a row for details.` : "Loading…"}</p>
      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHead id="ip" sort={sort} setSort={setSort} initial="asc">IP</SortHead>
              <SortHead id="requests" sort={sort} setSort={setSort} className="text-right">Requests</SortHead>
              <SortHead id="paths" sort={sort} setSort={setSort} className="hidden text-right sm:table-cell">Paths</SortHead>
              <SortHead id="network" sort={sort} setSort={setSort} initial="asc" className="hidden md:table-cell">Network</SortHead>
              <SortHead id="country" sort={sort} setSort={setSort} initial="asc" className="hidden lg:table-cell">Location</SortHead>
              <SortHead id="last" sort={sort} setSort={setSort} className="hidden md:table-cell">Seen</SortHead>
              <SortHead id="verdict" sort={sort} setSort={setSort} initial="asc">Verdict</SortHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.rows.map((row) => {
              const errorRate = row.errors / row.requests;
              return (
                <TableRow key={row.ip} className={cn("cursor-pointer", ip === row.ip && "bg-muted")} onClick={() => setIp(row.ip)}>
                  <TableCell className="font-mono text-xs">
                    <span className="mr-2" title={countryName(row.country)}>{flag(row.country)}</span>{row.ip}
                    <div className="mt-0.5 font-sans text-muted-foreground">{row.hosts?.split(",").join(", ")}</div>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular">{number(row.requests)}</TableCell>
                  <TableCell className="hidden text-right tabular sm:table-cell">{number(row.paths)}</TableCell>
                  <TableCell className="hidden max-w-56 truncate text-xs text-muted-foreground md:table-cell">{row.asn_name}</TableCell>
                  <TableCell className="hidden max-w-48 text-xs text-muted-foreground lg:table-cell">
                    <div className="truncate text-foreground">{[row.city, countryName(row.country)].filter(Boolean).join(", ")}</div>
                    <div className="truncate">{[row.browser, row.os, row.device].filter(Boolean).join(" · ")}</div>
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    <div>{relative(row.last)}</div>
                    <div>first {relative(row.first)}</div>
                  </TableCell>
                  <TableCell>
                    <VerdictBadge verdict={row.bot ? "bot" : row.probes > 0 || errorRate > 0.8 ? "scanner" : "human"} bot={row.bot} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
      <IpSheet ip={ip} onClose={() => setIp(null)} onShowRequests={(value) => { setIp(null); openIp(value); }} />
      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span className="tabular">Page {page} of {number(pages)}</span>
        <Button variant="outline" size="icon" className="size-8" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
        <Button variant="outline" size="icon" className="size-8" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
      </div>
    </div>
  );
}
