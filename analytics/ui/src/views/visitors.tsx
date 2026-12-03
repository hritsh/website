import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, countryName, flag, number, query, relative, type Page, type State, type Visitor } from "@/lib/api";

export function Visitors({ state, openIp, version }: { state: State; openIp: (ip: string) => void; version: number }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<Visitor>>();
  const key = query(state);
  useEffect(() => setPage(1), [key]);
  useEffect(() => {
    let live = true;
    api<Page<Visitor>>(`/api/visitors?${query(state, { page })}`).then((r) => live && setData(r));
    return () => { live = false; };
  }, [key, page, version]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{data ? `${number(data.total)} distinct IPs, busiest first. Click one to see its requests.` : "Loading…"}</p>
      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>IP</TableHead>
              <TableHead className="text-right">Requests</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Paths</TableHead>
              <TableHead className="hidden md:table-cell">Network</TableHead>
              <TableHead className="hidden lg:table-cell">Client</TableHead>
              <TableHead className="hidden md:table-cell">Seen</TableHead>
              <TableHead>Verdict</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.rows.map((row) => {
              const errorRate = row.errors / row.requests;
              return (
                <TableRow key={row.ip} className="cursor-pointer" onClick={() => openIp(row.ip)}>
                  <TableCell className="font-mono text-xs">
                    <span className="mr-2" title={countryName(row.country)}>{flag(row.country)}</span>{row.ip}
                    <div className="mt-0.5 font-sans text-muted-foreground">{row.hosts?.split(",").join(", ")}</div>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular">{number(row.requests)}</TableCell>
                  <TableCell className="hidden text-right tabular sm:table-cell">{number(row.paths)}</TableCell>
                  <TableCell className="hidden max-w-56 truncate text-xs text-muted-foreground md:table-cell">{row.asn_name}</TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">{[row.browser, row.os, row.device].filter(Boolean).join(" · ")}</TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    <div>{relative(row.last)}</div>
                    <div>first {relative(row.first)}</div>
                  </TableCell>
                  <TableCell>
                    {row.bot ? <Badge variant="secondary">{row.bot}</Badge>
                      : row.probes > 0 || errorRate > 0.8 ? <Badge variant="outline" className="border-warning/40 bg-warning/10 text-warning">Scanner</Badge>
                      : <Badge variant="outline" className="border-success/40 bg-success/10 text-success">Likely human</Badge>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span className="tabular">Page {page} of {number(pages)}</span>
        <Button variant="outline" size="icon" className="size-8" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
        <Button variant="outline" size="icon" className="size-8" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
      </div>
    </div>
  );
}
