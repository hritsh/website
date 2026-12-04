import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, XAxis } from "recharts";
import { MapPin, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { IpSheet, VerdictBadge } from "@/components/ip-sheet";
import { compareBy, SortHead } from "@/components/sort-head";
import { WorldMap, type MapPoint } from "@/components/world-map";
import { api, countryName, flag, number, place, query, relative, type Lastfm as Data, type LastfmVisitor, type Range, type Sort, type State } from "@/lib/api";
import { cn } from "@/lib/utils";

type Show = "people" | "everyone" | "bots";
const chartConfig = { redirects: { label: "Redirects", color: "var(--chart-5)" } } satisfies ChartConfig;
const locationKey = (row: LastfmVisitor) => row.lat != null ? `${row.lat},${row.lon}` : `country:${row.country}`;

export function Lastfm({ state, update, version, refresh, showRequests }: {
  state: State; update: (patch: Partial<State>) => void; version: number; refresh: () => void; showRequests: (ip: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [show, setShow] = useState<Show>("people");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>({ key: "last", dir: "desc" });
  const [ip, setIp] = useState<string | null>(null);
  const [side, setSide] = useState("cities");

  // Only the date range applies here; this tab has its own filters.
  const key = query({ ...state, filters: [], search: "", traffic: "all" });
  useEffect(() => {
    let live = true;
    setLoading(true);
    api<Data>(`/api/lastfm?${key}`).then((r) => live && (setData(r), setError(""))).catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [key, version]);

  const shown = useMemo(() => (data?.visitors ?? []).filter((row) =>
    show === "everyone" || (show === "people" ? row.verdict === "human" : row.verdict !== "human")), [data, show]);
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return shown
      .filter((row) => !location || locationKey(row) === location)
      .filter((row) => !needle || [row.ip, row.city, row.region, countryName(row.country), row.asn_name, row.browser, row.os, row.device, row.referrers]
        .some((v) => v?.toLowerCase().includes(needle)))
      .sort(compareBy<LastfmVisitor>(sort, (row, k) => k === "place" ? place(row) : k === "client" ? `${row.browser} ${row.os}` : (row as never)[k]));
  }, [shown, search, location, sort]);

  const points = useMemo<MapPoint[]>(() => {
    const groups = new Map<string, LastfmVisitor[]>();
    for (const row of shown) if (row.lat != null) groups.set(locationKey(row), [...(groups.get(locationKey(row)) ?? []), row]);
    return [...groups].map(([id, group]) => ({
      id, lat: group[0].lat!, lon: group[0].lon!, weight: group.reduce((s, r) => s + r.visits, 0),
      title: `${flag(group[0].country)} ${place(group[0])}`,
      tone: group.every((r) => r.verdict !== "human") ? "muted" as const : undefined,
      lines: [
        `${group.length} ${group.length === 1 ? "visitor" : "visitors"} · ${group.reduce((s, r) => s + r.visits, 0)} visits`,
        ...group.slice(0, 4).map((r) => `${r.ip} · ${relative(r.last)}`),
        ...(group.length > 4 ? [`+${group.length - 4} more`] : []),
      ],
    }));
  }, [shown]);

  const people = data?.visitors.filter((r) => r.verdict === "human") ?? [];
  const places = new Set(people.map((r) => r.city ? `${r.city},${r.country}` : r.country));
  const browsed = people.filter((r) => r.elsewhere > 0).length;
  const returning = people.filter((r) => r.visits > 1).length;
  const selectedPlace = location ? shown.find((r) => locationKey(r) === location) : undefined;

  const tally = (pick: (r: LastfmVisitor) => string) => {
    const counts = new Map<string, number>();
    for (const row of shown) counts.set(pick(row) || "Unknown", (counts.get(pick(row) || "Unknown") ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8);
  };
  const sideRows = side === "cities" ? tally((r) => `${flag(r.country)} ${r.city || countryName(r.country)}`)
    : side === "networks" ? tally((r) => r.asn_name) : side === "referrers" ? tally((r) => r.referrers?.split(",")[0] || "Direct")
    : tally((r) => [r.device, r.os].filter(Boolean).join(" · "));
  const sideMax = Math.max(1, ...sideRows.map(([, c]) => c));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={state.range === "custom" || state.range === "1h" ? "30d" : state.range} onValueChange={(range) => update({ range: range as Range })}>
          <SelectTrigger size="sm" className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="24h">Last 24 hours</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
        <ToggleGroup type="single" variant="outline" size="sm" value={show} onValueChange={(v) => v && setShow(v as Show)}>
          <ToggleGroupItem value="people" className="px-3">People</ToggleGroupItem>
          <ToggleGroupItem value="bots" className="px-3">Bots &amp; scanners</ToggleGroupItem>
          <ToggleGroupItem value="everyone" className="px-3">Everyone</ToggleGroupItem>
        </ToggleGroup>
        <Button variant="ghost" size="icon" className="size-8" onClick={refresh} aria-label="Refresh">
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
        </Button>
        <div className="relative w-full sm:ml-auto sm:w-72">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="City, IP, network, device…" className="h-8 pl-8" />
        </div>
      </div>

      {error && <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 [&>*]:min-w-0">
        {data ? <>
          <Stat label="Profile opens" value={number(data.redirects)} detail="All redirects, unsampled" />
          <Stat label="People" value={number(people.length)} detail={`${number(data.visitors.length - people.length)} bots and scanners hidden`} />
          <Stat label="Places" value={number(places.size)} detail={`${number(returning)} came back more than once`} />
          <Stat label="Also browsed hritish.com" value={number(browsed)} detail={people.length ? `${Math.round((100 * browsed) / people.length)}% of people` : "—"} />
        </> : Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[6.5rem]" />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        <Card className="gap-0 py-0 lg:col-span-2">
          <CardHeader className="border-b py-4 [.border-b]:pb-4">
            <CardTitle className="text-sm">Where they are</CardTitle>
            <CardDescription>City-level estimates. Click a dot to list the visitors there.</CardDescription>
            {location && (
              <CardAction>
                <Button variant="secondary" size="sm" className="h-7" onClick={() => setLocation(null)}>
                  <MapPin /> {selectedPlace ? (selectedPlace.city || countryName(selectedPlace.country)) : "Location"} <X />
                </Button>
              </CardAction>
            )}
          </CardHeader>
          <CardContent className="p-2 sm:p-4">
            {data ? <WorldMap points={points} selected={location ?? undefined} onPoint={(id) => {
              const here = shown.filter((r) => locationKey(r) === id);
              if (here.length === 1) setIp(here[0].ip);
              setLocation(location === id ? null : id);
            }} /> : <Skeleton className="aspect-[2/1] w-full" />}
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <CardHeader className="border-b py-4 [.border-b]:pb-4">
            <CardTitle className="text-sm">Profile opens</CardTitle>
            <CardDescription>{data ? `${number(data.redirects)} in this range` : "Loading…"}</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pt-4 pb-2">
            {data && (
              <ChartContainer config={chartConfig} className="aspect-auto h-28 w-full">
                <BarChart data={data.series} margin={{ left: 4, right: 4 }}>
                  <XAxis dataKey="time" hide />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={(v) => new Date(v).toLocaleString(undefined, data.bucketSeconds < 86400 ? { weekday: "short", hour: "numeric" } : { month: "short", day: "numeric" })} />} />
                  <Bar dataKey="redirects" fill="var(--color-redirects)" radius={2} isAnimationActive={false} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
          <div className="border-t px-4 pt-3">
            <Tabs value={side} onValueChange={setSide}>
              <TabsList className="h-8 w-full">
                {[["cities", "Cities"], ["networks", "Networks"], ["devices", "Devices"], ["referrers", "From"]].map(([v, l]) => (
                  <TabsTrigger key={v} value={v} className="px-2 text-xs">{l}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <div className="flex flex-col gap-0.5 p-2">
            {sideRows.map(([label, count]) => (
              <div key={label} className="relative flex h-7 items-center justify-between gap-3 rounded-md px-2 text-sm">
                <span className="absolute inset-y-0.5 left-0 rounded-[5px] bg-chart-5/15" style={{ width: `${Math.max(2, (100 * count) / sideMax)}%` }} />
                <span className="relative min-w-0 truncate">{label}</span>
                <span className="relative font-medium tabular">{count}</span>
              </div>
            ))}
            {data && !sideRows.length && <p className="py-6 text-center text-sm text-muted-foreground">No visitors yet.</p>}
          </div>
        </Card>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-4 [.border-b]:pb-4">
          <CardTitle className="text-sm">Visitors</CardTitle>
          <CardDescription>{data ? `${number(rows.length)} of ${number(shown.length)} shown · click a row for details` : "Loading…"}</CardDescription>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHead id="last" sort={sort} setSort={setSort}>Last visit</SortHead>
              <SortHead id="place" sort={sort} setSort={setSort} initial="asc">Location</SortHead>
              <SortHead id="asn_name" sort={sort} setSort={setSort} initial="asc" className="hidden md:table-cell">Network</SortHead>
              <SortHead id="client" sort={sort} setSort={setSort} initial="asc" className="hidden lg:table-cell">Device</SortHead>
              <SortHead id="visits" sort={sort} setSort={setSort} className="text-right">Visits</SortHead>
              <SortHead id="elsewhere" sort={sort} setSort={setSort} className="hidden text-right sm:table-cell">Site hits</SortHead>
              <TableHead className="hidden sm:table-cell">Verdict</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.ip} className={cn("cursor-pointer", ip === row.ip && "bg-muted")} onClick={() => setIp(row.ip)}>
                <TableCell className="tabular" title={new Date(row.last).toLocaleString()}>
                  <div>{relative(row.last)}</div>
                  <div className="text-xs text-muted-foreground">{new Date(row.last).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</div>
                </TableCell>
                <TableCell className="max-w-64">
                  <div className="truncate">{flag(row.country)} {place(row)}</div>
                  <div className="truncate font-mono text-xs text-muted-foreground">{row.ip}</div>
                </TableCell>
                <TableCell className="hidden max-w-56 truncate text-xs text-muted-foreground md:table-cell">{row.asn_name}</TableCell>
                <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                  {[row.browser, row.os, row.device].filter(Boolean).join(" · ")}
                  {row.referrers && <div className="truncate">from {row.referrers.split(",").join(", ")}</div>}
                </TableCell>
                <TableCell className="text-right font-medium tabular">{number(row.visits)}</TableCell>
                <TableCell className="hidden text-right tabular text-muted-foreground sm:table-cell">{row.elsewhere ? number(row.elsewhere) : "—"}</TableCell>
                <TableCell className="hidden sm:table-cell"><VerdictBadge verdict={row.verdict} bot={row.bot} /></TableCell>
              </TableRow>
            ))}
            {data && !rows.length && (
              <TableRow><TableCell colSpan={7} className="h-28 text-center text-muted-foreground">Nobody matches. Try a wider range or “Everyone”.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
      <p className="text-xs text-muted-foreground">
        Visitors come from Cloudflare's sampled request log; the profile-open count is unsampled. Locations are city-level estimates.{" "}
        <a href="https://db-ip.com" target="_blank" rel="noreferrer noopener" className="underline underline-offset-2">IP Geolocation by DB-IP</a>.
      </p>

      <IpSheet ip={ip} onClose={() => setIp(null)} onShowRequests={showRequests} />
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card className="gap-1 px-5 py-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold tracking-tight tabular">{value}</div>
      <div className="truncate text-xs text-muted-foreground">{detail}</div>
    </Card>
  );
}

