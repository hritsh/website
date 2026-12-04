export type Range = "1h" | "24h" | "7d" | "30d" | "all" | "custom";
export type Traffic = "all" | "humans" | "bots" | "probes";
export type Filter = { key: string; value: string; negate?: boolean };
export type View = "overview" | "lastfm" | "requests" | "visitors" | "counters";

export type State = {
  view: View;
  range: Range;
  from?: string;
  to?: string;
  traffic: Traffic;
  filters: Filter[];
  search: string;
};

export type Row = { value: string; count: number; visitors: number; errors?: number };
export type Totals = {
  requests: number; visitors: number; countries: number; errors: number; server_errors: number;
  cache_hits: number; bots: number; probes: number; mobile: number; paths: number;
};
export type Point = { time: string; "2xx": number; "3xx": number; "4xx": number; "5xx": number; visitors: number };
export type Insight = { tone: "up" | "down" | "info" | "warn"; title: string; detail: string; filter?: { key: string; value: string } };
export type Counter = { actual: number | null; displayed: number | null; minimum: number; maximum: number | null; offset: number; enabled: boolean };
export type Insights = {
  start: string; end: string; bucketSeconds: number;
  totals: Totals; previous: Totals; series: Point[];
  counterSeries: { time: string; homepage: number; lastfm: number }[];
  breakdowns: Record<string, Row[]>; heatmap: number[][]; probes: Row[];
  insights: Insight[]; counters: Record<string, Counter>;
  coverage: { stream: string; start: string; end: string }[];
};
export type RequestRow = Record<string, unknown> & {
  rayName: string; datetime: string; clientRequestHTTPHost: string; clientRequestPath: string;
  edgeResponseStatus: number; clientIP: string; clientCountryName: string;
};
export type Page<T> = { rows: T[]; total: number; pageSize: number };
export type Place = { city?: string; region?: string; lat?: number; lon?: number };
export type Visitor = Place & {
  ip: string; requests: number; first: string; last: string; paths: number; errors: number; probes: number;
  country: string; asn_name: string; device: string; browser: string; os: string; bot: string; hosts: string;
};
export type Verdict = "human" | "bot" | "scanner";
export type LastfmVisitor = Place & {
  ip: string; visits: number; first: string; last: string; country: string; asn_name: string; asn: string;
  device: string; browser: string; os: string; bot: string; probes: number; referrers: string | null; paths: string;
  verdict: Verdict; elsewhere: number;
};
export type Lastfm = {
  start: string; end: string; bucketSeconds: number; visitors: LastfmVisitor[]; redirects: number;
  series: { time: string; redirects: number }[];
};
export type IpDetails = {
  ip: string; requests: number; first: string; last: string; paths: number; errors: number; probes: number;
  country: string; asn: string; asn_name: string; bot: string; lastfm: number; homepage: number; verdict: Verdict;
  hostname: string; location: (Place & { lat: number; lon: number }) | null;
  hosts: { value: string; count: number }[]; userAgents: { value: string; count: number }[];
  referrers: { value: string; count: number }[];
  history: { time: string; host: string; method: string; path: string; query: string; status: number; ref_host: string;
    browser: string; os: string; device: string; colo: string; bot: string; pattern: number; ua: string }[];
};
export type Sort = { key: string; dir: "asc" | "desc" };

export function place(row: Place & { country?: string }) {
  return [row.city, row.region && row.region !== row.city ? row.region : "", countryName(row.country ?? "")]
    .filter((part) => part && part !== "Unknown").join(", ") || "Unknown location";
}

export const FILTER_LABELS: Record<string, string> = {
  host: "Host", path: "Path", method: "Method", status: "Status", status_class: "Status class",
  ip: "IP", country: "Country", ref_host: "Referrer", browser: "Browser", os: "OS", device: "Device",
  asn_name: "Network", colo: "Edge", cache: "Cache", bot: "Bot", content_type: "Content type",
  protocol: "Protocol", security: "Security",
};

const RANGES: Record<Exclude<Range, "all" | "custom">, number> = {
  "1h": 3_600_000, "24h": 86_400_000, "7d": 7 * 86_400_000, "30d": 30 * 86_400_000,
};

const VIEWS: View[] = ["overview", "lastfm", "requests", "visitors", "counters"];

export function readState(): State {
  const params = new URLSearchParams(location.search);
  const view = location.pathname.replace(/^\//, "") as View;
  const filters: Filter[] = [];
  for (const [key, value] of params) {
    const name = key.replace(/^-/, "");
    if (name in FILTER_LABELS) filters.push({ key: name, value, negate: key.startsWith("-") });
  }
  return {
    view: VIEWS.includes(view) ? view : "overview",
    range: (params.get("range") as Range) || "7d",
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    traffic: (params.get("traffic") as Traffic) || "all",
    filters,
    search: params.get("search") ?? "",
  };
}

export function writeState(state: State) {
  const params = new URLSearchParams();
  if (state.range !== "7d") params.set("range", state.range);
  if (state.range === "custom" && state.from && state.to) {
    params.set("from", state.from);
    params.set("to", state.to);
  }
  if (state.traffic !== "all") params.set("traffic", state.traffic);
  for (const f of state.filters) params.append((f.negate ? "-" : "") + f.key, f.value);
  if (state.search) params.set("search", state.search);
  const path = state.view === "overview" ? "/" : `/${state.view}`;
  const url = path + (params.size ? `?${params}` : "");
  if (url !== location.pathname + location.search) history.pushState(null, "", url);
}

/** Query parameters for the API; relative ranges round to five minutes so the server can cache them. */
export function query(state: State, extra: Record<string, string | number> = {}) {
  const params = new URLSearchParams();
  if (state.range === "custom" && state.from && state.to) {
    params.set("start", new Date(state.from).toISOString());
    params.set("end", new Date(state.to).toISOString());
  } else if (state.range !== "all" && state.range !== "custom") {
    const start = Math.floor((Date.now() - RANGES[state.range]) / 300_000) * 300_000;
    params.set("start", new Date(start).toISOString());
  }
  params.set("tz", String(-new Date().getTimezoneOffset()));
  if (state.traffic !== "all") params.set("traffic", state.traffic);
  for (const f of state.filters) params.append((f.negate ? "-" : "") + f.key, f.value);
  if (state.search) params.set("search", state.search);
  for (const [key, value] of Object.entries(extra)) params.set(key, String(value));
  return params.toString();
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body as T;
}

export const number = (value: number | null | undefined) => value == null ? "—" : value.toLocaleString();
export const compact = (value: number) =>
  Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
export const pct = (part: number, whole: number) => whole ? `${((100 * part) / whole).toFixed(1)}%` : "—";

const regions = new Intl.DisplayNames(undefined, { type: "region" });
export function countryName(code: string) {
  if (!code || code.length !== 2 || code === "XX" || code === "T1") return code === "T1" ? "Tor" : "Unknown";
  try { return regions.of(code) ?? code; } catch { return code; }
}
export function flag(code: string) {
  if (!code || code.length !== 2 || !/^[A-Z]{2}$/.test(code) || code === "XX" || code === "T1") return "🏳️";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

export function displayValue(key: string, value: string) {
  if (value === "") return "(none)";
  if (key === "country") return `${flag(value)} ${countryName(value)}`;
  if (key === "traffic") return { humans: "Humans", bots: "Verified bots", probes: "Scanners", all: "All" }[value] ?? value;
  return value;
}

export function relative(iso: string) {
  const seconds = (Date.now() - Date.parse(iso)) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return rtf.format(-Math.round(seconds / size), unit);
  return "just now";
}
