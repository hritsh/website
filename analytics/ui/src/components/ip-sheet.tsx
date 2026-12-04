import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, ListFilter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { WorldMap } from "@/components/world-map";
import { api, flag, number, place, relative, type IpDetails, type Verdict } from "@/lib/api";
import { statusTone } from "@/views/requests";
import { cn } from "@/lib/utils";

export function VerdictBadge({ verdict, bot }: { verdict: Verdict; bot?: string }) {
  if (verdict === "bot") return <Badge variant="secondary">{bot || "Bot"}</Badge>;
  if (verdict === "scanner") return <Badge variant="outline" className="border-warning/40 bg-warning/10 text-warning">Scanner</Badge>;
  return <Badge variant="outline" className="border-success/40 bg-success/10 text-success">Likely human</Badge>;
}

/** Everything archived about one IP: location, network, clients and its full request history. */
export function IpSheet({ ip, onClose, onShowRequests }: { ip: string | null; onClose: () => void; onShowRequests?: (ip: string) => void }) {
  const [data, setData] = useState<IpDetails>();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!ip) return;
    let live = true;
    setData(undefined);
    setError("");
    api<IpDetails>(`/api/ip?ip=${encodeURIComponent(ip)}`)
      .then((result) => live && setData(result))
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [ip]);

  const copy = () => {
    if (!ip) return;
    navigator.clipboard?.writeText(ip).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1200); }).catch(() => {});
  };

  return (
    <Sheet open={!!ip} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2 pr-8">
            <span className="truncate font-mono text-sm">{ip}</span>
            <Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={copy} aria-label="Copy IP">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </Button>
            {data && <VerdictBadge verdict={data.verdict} bot={data.bot} />}
          </SheetTitle>
          <SheetDescription>
            {data ? <>{flag(data.country)} {place({ ...data.location, country: data.country })}</> : error || "Loading…"}
          </SheetDescription>
        </SheetHeader>

        {!data && !error && (
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}

        {data && (
          <div className="flex flex-col">
            {data.location && (
              <div className="border-b px-2 py-1">
                <WorldMap compact selected="here" points={[{
                  id: "here", lat: data.location.lat, lon: data.location.lon, weight: 1,
                  title: place({ ...data.location, country: data.country }), lines: [`${data.location.lat}, ${data.location.lon}`],
                }]} />
              </div>
            )}

            <dl className="grid grid-cols-2 gap-px border-b bg-border text-sm sm:grid-cols-3">
              {([
                ["Last.fm visits", number(data.lastfm)],
                ["Homepage visits", number(data.homepage)],
                ["All requests", number(data.requests)],
                ["First seen", relative(data.first), new Date(data.first).toLocaleString()],
                ["Last seen", relative(data.last), new Date(data.last).toLocaleString()],
                ["Errors", number(data.errors)],
              ] as [string, string, string?][]).map(([label, value, title]) => (
                <div key={label} className="bg-background px-4 py-3" title={title}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 font-medium tabular">{value}</dd>
                </div>
              ))}
            </dl>

            <Section title="Network">
              <Fact label="Provider">{data.asn_name || "Unknown"}{data.asn ? <span className="text-muted-foreground"> · AS{data.asn}</span> : null}</Fact>
              <Fact label="Hostname"><span className="font-mono text-xs">{data.hostname || "No reverse DNS"}</span></Fact>
              {data.location && <Fact label="Coordinates"><span className="tabular">{data.location.lat}, {data.location.lon}</span> <span className="text-muted-foreground">(city-level estimate)</span></Fact>}
            </Section>

            <Section title="Clients">
              {data.userAgents.map((ua) => (
                <div key={ua.value} className="flex items-start justify-between gap-3 py-1">
                  <span className="break-all font-mono text-xs">{ua.value || "(no user agent)"}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular">{number(ua.count)}×</span>
                </div>
              ))}
            </Section>

            <Section title="Sites and referrers">
              <div className="flex flex-wrap gap-1.5">
                {data.hosts.map((h) => <Badge key={h.value} variant="outline" className="font-normal">{h.value} <span className="text-muted-foreground">{h.count}</span></Badge>)}
                {data.referrers.filter((r) => r.value).map((r) => (
                  <Badge key={r.value} variant="secondary" className="font-normal">← {r.value} <span className="text-muted-foreground">{r.count}</span></Badge>
                ))}
              </div>
            </Section>

            <Section title={`Activity (${number(data.history.length)}${data.history.length < data.requests ? ` of ${number(data.requests)}` : ""})`}>
              <ol className="relative ml-1 border-l">
                {data.history.map((row, index) => (
                  <li key={index} className="relative py-1.5 pl-4" title={row.ua}>
                    <span className={cn("absolute top-3 -left-[4.5px] size-2 rounded-full",
                      row.host === "lastfm.hritish.com" ? "bg-chart-5" : row.pattern ? "bg-warning" : "bg-muted-foreground/50")} />
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={cn("h-5 px-1.5 font-mono text-[10px]", statusTone(row.status))}>{row.status}</Badge>
                      <span className="min-w-0 truncate font-mono text-xs">
                        <span className="text-muted-foreground">{row.host}</span>{row.path}{row.query}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {new Date(row.time).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                      {" · "}{[row.browser, row.os, row.device].filter(Boolean).join(" · ")}
                      {row.ref_host ? ` · from ${row.ref_host}` : ""}
                    </div>
                  </li>
                ))}
              </ol>
            </Section>

            <div className="flex flex-wrap gap-2 p-4">
              {onShowRequests && (
                <Button variant="outline" size="sm" onClick={() => onShowRequests(data.ip)}><ListFilter /> Show in Requests</Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <a href={`https://ipinfo.io/${encodeURIComponent(data.ip)}`} target="_blank" rel="noreferrer noopener"><ExternalLink /> ipinfo.io</a>
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b px-4 py-3">
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}
