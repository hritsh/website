import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Bot, Globe2, Info, Radar, ShieldAlert, Sparkles, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { WorldMap } from "@/components/world-map";
import { compact, displayValue, number, pct, type Filter, type Insight, type Insights, type Row, type Totals } from "@/lib/api";
import { cn } from "@/lib/utils";

type AddFilter = (filter: Filter) => void;

const statusConfig = {
  "2xx": { label: "2xx", color: "var(--chart-2)" },
  "3xx": { label: "3xx", color: "var(--chart-1)" },
  "4xx": { label: "4xx", color: "var(--chart-3)" },
  "5xx": { label: "5xx", color: "var(--chart-4)" },
} satisfies ChartConfig;
const visitorConfig = { visitors: { label: "Unique IPs", color: "var(--chart-1)" } } satisfies ChartConfig;
const counterConfig = {
  homepage: { label: "Homepage", color: "var(--chart-1)" },
  lastfm: { label: "Last.fm", color: "var(--chart-5)" },
} satisfies ChartConfig;

export function Overview({ data, loading, addFilter, setTraffic }: {
  data?: Insights; loading: boolean; addFilter: AddFilter; setTraffic: (value: "probes" | "bots") => void;
}) {
  if (!data) return <OverviewSkeleton />;
  const { totals, previous } = data;
  return (
    <div className={cn("flex min-w-0 flex-col gap-4 transition-opacity [&>*]:min-w-0", loading && "opacity-60")}>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Requests" value={totals.requests} previous={previous.requests} />
        <Stat label="Unique IPs" value={totals.visitors} previous={previous.visitors} />
        <Stat label="Countries" value={totals.countries} previous={previous.countries} />
        <Stat label="Unique paths" value={totals.paths} previous={previous.paths} />
        <Stat label="Error rate" text={pct(totals.errors, totals.requests)} value={rate(totals, "errors")} previous={rate(previous, "errors")} invert />
        <Stat label="Scanner traffic" text={pct(totals.probes, totals.requests)} value={rate(totals, "probes")} previous={rate(previous, "probes")} invert />
      </div>

      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0">
        <TrafficCard data={data} />
        <InsightsCard insights={data.insights} addFilter={addFilter} setTraffic={setTraffic} />
      </div>

      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-4 [.border-b]:pb-4">
          <CardTitle className="flex items-center gap-2 text-sm"><Globe2 className="size-4 text-muted-foreground" /> Where requests come from</CardTitle>
          <CardDescription>Click a country to filter. Darker means more requests.</CardDescription>
        </CardHeader>
        <div className="grid lg:grid-cols-[1fr_320px] [&>*]:min-w-0">
          <div className="p-4"><WorldMap rows={data.breakdowns.country} onSelect={(value) => addFilter({ key: "country", value })} /></div>
          <div className="border-t p-2 lg:border-t-0 lg:border-l">
            <BarList rows={data.breakdowns.country.slice(0, 12)} total={totals.requests} field="country" addFilter={addFilter} />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Breakdown title="Pages" data={data} addFilter={addFilter} tabs={[["path", "Paths"], ["host", "Hosts"], ["ref_host", "Referrers"]]} />
        <Breakdown title="Sources" data={data} addFilter={addFilter} tabs={[["asn_name", "Networks"], ["ip", "IPs"], ["colo", "Edge"]]} />
        <Breakdown title="Clients" data={data} addFilter={addFilter} tabs={[["browser", "Browsers"], ["os", "OS"], ["device", "Devices"], ["bot", "Bots"]]} />
        <Breakdown title="Responses" data={data} addFilter={addFilter} tabs={[["status", "Status"], ["cache", "Cache"], ["content_type", "Type"], ["protocol", "Protocol"], ["method", "Method"]]} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <Heatmap matrix={data.heatmap} />
        <Card className="gap-0 py-0">
          <CardHeader className="border-b py-4 [.border-b]:pb-4">
            <CardTitle className="flex items-center gap-2 text-sm"><ShieldAlert className="size-4 text-muted-foreground" /> Most probed paths</CardTitle>
            <CardDescription>{number(totals.probes)} requests look like vulnerability scans.</CardDescription>
          </CardHeader>
          <div className="p-2">
            {data.probes.length ? <BarList rows={data.probes} total={totals.probes} field="path" addFilter={addFilter} tone="warning" />
              : <Empty>No scanner traffic in this view.</Empty>}
          </div>
        </Card>
      </div>
      <p className="pb-4 text-center text-xs text-muted-foreground">
        Request details are Cloudflare's adaptive samples ({data.coverage.map((c) => `${c.stream}: ${new Date(c.start).toLocaleDateString()} → ${new Date(c.end).toLocaleString()}`).join(" · ")}).
      </p>
    </div>
  );
}

function rate(totals: Totals, key: "errors" | "probes") {
  return totals.requests ? (100 * totals[key]) / totals.requests : 0;
}

function Stat({ label, value, previous, text, invert }: { label: string; value: number; previous: number; text?: string; invert?: boolean }) {
  const change = previous ? ((value - previous) / previous) * 100 : null;
  const good = change != null && (invert ? change < 0 : change > 0);
  return (
    <div className="flex flex-col gap-1 bg-card p-4">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight tabular">{text ?? number(value)}</span>
        {change != null && Math.abs(change) >= 0.1 && (
          <span className={cn("inline-flex items-center text-xs font-medium tabular", good ? "text-success" : "text-destructive")}>
            {change > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(change) >= 1000 ? compact(Math.abs(change)) : Math.abs(change).toFixed(0)}%
          </span>
        )}
      </div>
    </div>
  );
}

function tick(bucketSeconds: number) {
  const options: Intl.DateTimeFormatOptions = bucketSeconds < 86400
    ? { month: "short", day: "numeric", hour: "numeric" }
    : { month: "short", day: "numeric" };
  const formatter = new Intl.DateTimeFormat(undefined, options);
  return (value: string) => formatter.format(new Date(value));
}

function TrafficCard({ data }: { data: Insights }) {
  const [mode, setMode] = useState("requests");
  const format = useMemo(() => tick(data.bucketSeconds), [data.bucketSeconds]);
  const counterTotal = data.counterSeries.reduce((sum, p) => sum + p.homepage + p.lastfm, 0);
  const axis = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="3 3" />
      <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={8} minTickGap={40} tickFormatter={format} />
      <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => compact(v)} />
    </>
  );
  const tooltip = <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent labelFormatter={(v) => new Date(v).toLocaleString()} indicator="dot" />} />;

  return (
    <Card className="gap-0 py-0 xl:col-span-2">
      <CardHeader className="flex flex-col gap-3 border-b py-4 sm:grid [.border-b]:pb-4">
        <CardTitle className="text-sm">Traffic</CardTitle>
        <CardDescription>
          {mode === "counters" ? `${number(counterTotal)} counted hits (unsampled)` : `${number(data.totals.requests)} requests`}
        </CardDescription>
        <CardAction className="max-w-full overflow-x-auto sm:col-start-2 sm:row-span-2 sm:row-start-1">
          <Tabs value={mode} onValueChange={setMode}>
            <TabsList className="h-8">
              <TabsTrigger value="requests" className="text-xs">Requests</TabsTrigger>
              <TabsTrigger value="visitors" className="text-xs">Unique IPs</TabsTrigger>
              <TabsTrigger value="counters" className="text-xs">Counters</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 pb-2">
        {mode === "requests" && (
          <ChartContainer config={statusConfig} className="aspect-auto h-72 w-full">
            <BarChart data={data.series}>
              {axis}{tooltip}
              {(["2xx", "3xx", "4xx", "5xx"] as const).map((key, i, all) => (
                <Bar key={key} dataKey={key} isAnimationActive={false} stackId="a" fill={`var(--color-${key})`} radius={i === all.length - 1 ? [3, 3, 0, 0] : 0} />
              ))}
              <ChartLegend content={<ChartLegendContent />} />
            </BarChart>
          </ChartContainer>
        )}
        {mode === "visitors" && (
          <ChartContainer config={visitorConfig} className="aspect-auto h-72 w-full">
            <AreaChart data={data.series}>
              <defs>
                <linearGradient id="fill-visitors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-visitors)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--color-visitors)" stopOpacity={0} />
                </linearGradient>
              </defs>
              {axis}{tooltip}
              <Area dataKey="visitors" type="monotone" stroke="var(--color-visitors)" fill="url(#fill-visitors)" strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
        )}
        {mode === "counters" && (
          <ChartContainer config={counterConfig} className="aspect-auto h-72 w-full">
            <AreaChart data={data.counterSeries}>
              <defs>
                {Object.keys(counterConfig).map((key) => (
                  <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              {axis}{tooltip}
              <Area dataKey="homepage" type="monotone" stroke="var(--color-homepage)" fill="url(#fill-homepage)" strokeWidth={2} />
              <Area dataKey="lastfm" type="monotone" stroke="var(--color-lastfm)" fill="url(#fill-lastfm)" strokeWidth={2} />
              <ChartLegend content={<ChartLegendContent />} />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

const TONES = {
  up: { icon: TrendingUp, className: "text-success bg-success/10" },
  down: { icon: TrendingDown, className: "text-destructive bg-destructive/10" },
  warn: { icon: AlertTriangle, className: "text-warning bg-warning/10" },
  info: { icon: Info, className: "text-chart-1 bg-chart-1/10" },
};

function InsightsCard({ insights, addFilter, setTraffic }: { insights: Insight[]; addFilter: AddFilter; setTraffic: (v: "probes" | "bots") => void }) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4 [.border-b]:pb-4">
        <CardTitle className="flex items-center gap-2 text-sm"><Sparkles className="size-4 text-muted-foreground" /> Insights</CardTitle>
        <CardDescription>Generated from the current filters.</CardDescription>
      </CardHeader>
      <div className="flex max-h-[22rem] flex-col divide-y overflow-y-auto">
        {insights.map((insight, index) => {
          const tone = TONES[insight.tone];
          const Icon = insight.filter?.value === "bots" ? Bot : insight.filter?.value === "probes" ? Radar : insight.filter?.key === "ip" ? Users : tone.icon;
          const clickable = !!insight.filter;
          return (
            <button
              key={index}
              disabled={!clickable}
              onClick={() => {
                const f = insight.filter!;
                if (f.key === "traffic") setTraffic(f.value as "probes" | "bots");
                else addFilter({ key: f.key, value: f.value });
              }}
              className={cn("flex gap-3 px-4 py-3 text-left", clickable && "hover:bg-accent/50")}
            >
              <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md", tone.className)}><Icon className="size-3.5" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-medium leading-snug">{insight.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground break-words">{insight.detail}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function Breakdown({ title, data, tabs, addFilter }: { title: string; data: Insights; tabs: [string, string][]; addFilter: AddFilter }) {
  const [tab, setTab] = useState(tabs[0][0]);
  const [sort, setSort] = useState<"count" | "visitors" | "errors" | "value">("count");
  const rows = [...(data.breakdowns[tab] ?? [])].sort((a, b) =>
    sort === "value" ? a.value.localeCompare(b.value, undefined, { numeric: true }) : (b[sort] ?? 0) - (a[sort] ?? 0));
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-col gap-2 border-b py-3 sm:grid [.border-b]:pb-3">
        <CardTitle className="text-sm">{title}</CardTitle>
        <CardAction className="max-w-full overflow-x-auto sm:col-start-2 sm:row-span-2 sm:row-start-1">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="h-8">
              {tabs.map(([key, label]) => <TabsTrigger key={key} value={key} className="px-2.5 text-xs">{label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      <div className="h-[23rem] overflow-y-auto p-2">
        {rows.length ? <BarList rows={rows.slice(0, 12)} total={data.totals.requests} field={tab} addFilter={addFilter} metric={sort === "visitors" ? "visitors" : sort === "errors" ? "errors" : "count"}
          header={<Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger size="sm" className="-my-1 h-6 gap-1 border-none px-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground shadow-none"><SelectValue /></SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="count">Requests</SelectItem>
              <SelectItem value="visitors">Unique IPs</SelectItem>
              <SelectItem value="errors">Errors</SelectItem>
              <SelectItem value="value">A–Z</SelectItem>
            </SelectContent>
          </Select>} /> : <Empty>No data.</Empty>}
      </div>
    </Card>
  );
}

function BarList({ rows, total, field, addFilter, tone, metric = "count", header }: {
  rows: Row[]; total: number; field: string; addFilter: AddFilter; tone?: "warning"; metric?: "count" | "visitors" | "errors"; header?: React.ReactNode;
}) {
  const value = (row: Row) => row[metric] ?? 0;
  const max = Math.max(1, ...rows.map(value));
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex justify-between px-2 pb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <span>Value</span>{header ?? <span>Requests</span>}
      </div>
      {rows.map((row) => (
        <Tooltip key={row.value} delayDuration={500}>
          <TooltipTrigger asChild>
            <button
              onClick={(event) => addFilter({ key: field, value: row.value, negate: event.altKey || event.shiftKey })}
              className="group relative flex h-8 items-center justify-between gap-3 rounded-md px-2 text-left text-sm hover:bg-accent/60"
            >
              <span
                className={cn("absolute inset-y-0.5 left-0 rounded-[5px]", tone === "warning" ? "bg-warning/15" : "bg-chart-1/15")}
                style={{ width: `${Math.max(1.5, (100 * value(row)) / max)}%` }}
              />
              <span className={cn("relative min-w-0 truncate", field === "path" || field === "ip" ? "font-mono text-xs" : "")}>{displayValue(field, row.value)}</span>
              <span className="relative flex shrink-0 items-baseline gap-2 tabular">
                {metric === "count" && <span className="hidden text-xs text-muted-foreground group-hover:inline">{pct(row.count, total)}</span>}
                <span className="font-medium">{compact(value(row))}</span>
              </span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" align="start" className="max-w-md break-all">
            {displayValue(field, row.value)} · {number(row.count)} requests · {number(row.visitors)} IPs{row.errors ? ` · ${pct(row.errors, row.count)} errors` : ""}
            <div className="opacity-70">Click to filter · Shift-click to exclude</div>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function Heatmap({ matrix }: { matrix: number[][] }) {
  const max = Math.max(1, ...matrix.flat());
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4 [.border-b]:pb-4">
        <CardTitle className="text-sm">When traffic arrives</CardTitle>
        <CardDescription>Requests by weekday and hour, in your time zone.</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto p-4">
        <div className="grid min-w-[560px] grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-[3px] text-[10px] text-muted-foreground">
          <span />
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center">{h % 3 === 0 ? h : ""}</span>)}
          {order.map((d) => (
            <div key={d} className="contents">
              <span className="flex items-center">{DAYS[d]}</span>
              {matrix[d].map((value, h) => (
                <Tooltip key={h} delayDuration={0}>
                  <TooltipTrigger asChild>
                    <span
                      className="aspect-square rounded-[3px] bg-muted"
                      style={value ? { background: "var(--chart-1)", opacity: 0.15 + 0.85 * Math.sqrt(value / max) } : undefined}
                    />
                  </TooltipTrigger>
                  <TooltipContent>{DAYS[d]} {String(h).padStart(2, "0")}:00 · {number(value)} requests</TooltipContent>
                </Tooltip>
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">{children}</div>;
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-[86px] w-full" />
      <div className="grid gap-4 xl:grid-cols-3 [&>*]:min-w-0"><Skeleton className="h-96 xl:col-span-2" /><Skeleton className="h-96" /></div>
      <Skeleton className="h-[480px]" />
    </div>
  );
}
