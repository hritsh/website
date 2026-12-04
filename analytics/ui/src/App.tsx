import { useCallback, useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toolbar } from "@/components/toolbar";
import { Overview } from "@/views/overview";
import { Lastfm } from "@/views/lastfm";
import { Requests } from "@/views/requests";
import { Visitors } from "@/views/visitors";
import { Counters } from "@/views/counters";
import { api, query, readState, relative, writeState, type Filter, type Insights, type State, type View } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV: [View, string][] = [["overview", "Overview"], ["lastfm", "Last.fm"], ["requests", "Requests"], ["visitors", "Visitors"], ["counters", "Counters"]];

export default function App() {
  const [state, setState] = useState<State>(readState);
  const [data, setData] = useState<Insights>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const fresh = useRef(false);
  const [refreshed, setRefreshed] = useState<number>();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  const update = useCallback((patch: Partial<State>) => setState((current) => {
    const next = { ...current, ...patch };
    writeState(next);
    return next;
  }), []);
  const addFilter = useCallback((filter: Filter) => setState((current) => {
    const next = { ...current, filters: [...current.filters.filter((f) => f.key !== filter.key), filter] };
    writeState(next);
    return next;
  }), []);

  useEffect(() => {
    const onPop = () => setState(readState());
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const key = query(state);
  useEffect(() => {
    let live = true;
    setLoading(true);
    // A manual refresh skips the server's 90-second cache.
    const url = `/api/insights?${key}${fresh.current ? "&fresh=1" : ""}`;
    fresh.current = false;
    api<Insights>(url)
      .then((result) => { if (live) { setData(result); setError(""); setRefreshed(Date.now()); } })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [key, version]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* storage unavailable */ }
  }, [dark]);

  const synced = data?.coverage.map((c) => c.end).sort().at(-1);

  return (
    <TooltipProvider>
      <div className="min-h-screen overflow-x-clip">
        <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
            <span className="flex items-center gap-2 text-sm font-medium">
              <span className="flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-chart-1 to-chart-5 text-[10px] font-bold text-background">h</span>
              hritish.com
            </span>
            <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">Analytics</span>
            <div className="ml-auto flex items-center gap-3">
              {synced && (
                <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex" title={`Last Cloudflare sync ${new Date(synced).toLocaleString()}. The collector syncs every 15 minutes.${refreshed ? ` Dashboard refreshed ${new Date(refreshed).toLocaleTimeString()}.` : ""}`}>
                  <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-success" /></span>
                  Synced {relative(synced)}
                </span>
              )}
              <Button variant="ghost" size="icon" className="size-8" onClick={() => setDark(!dark)} aria-label="Toggle theme">
                {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
            </div>
          </div>
          <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 sm:px-4">
            {NAV.map(([view, label]) => (
              <button
                key={view}
                onClick={() => update({ view })}
                className={cn(
                  "relative px-3 pb-3 pt-1 text-sm transition-colors",
                  state.view === view ? "text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="rounded-md px-1 py-1 hover:bg-accent">{label}</span>
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto flex min-w-0 max-w-7xl [&>*]:min-w-0 flex-col gap-4 px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{NAV.find(([v]) => v === state.view)?.[1]}</h1>
          </div>
          {state.view !== "counters" && state.view !== "lastfm" && (
            <Toolbar state={state} update={update} breakdowns={data?.breakdowns} loading={loading} refresh={() => { fresh.current = true; setVersion((v) => v + 1); }} />
          )}
          {error && <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}
          {state.view === "overview" && (
            <Overview data={data} loading={loading} addFilter={addFilter} setTraffic={(traffic) => update({ traffic })} />
          )}
          {state.view === "lastfm" && (
            <Lastfm state={state} update={update} version={version} refresh={() => setVersion((v) => v + 1)} showRequests={(ip) => {
              const next = { ...state, view: "requests" as View, filters: [{ key: "host", value: "lastfm.hritish.com" }, { key: "ip", value: ip }] };
              writeState(next);
              setState(next);
            }} />
          )}
          {state.view === "requests" && <Requests state={state} update={update} addFilter={addFilter} version={version} />}
          {state.view === "visitors" && (
            <Visitors state={state} version={version} openIp={(ip) => {
              const next = { ...state, view: "requests" as View, filters: [...state.filters.filter((f) => f.key !== "ip"), { key: "ip", value: ip }] };
              writeState(next);
              setState(next);
            }} />
          )}
          {state.view === "counters" && <Counters counters={data?.counters} onSaved={() => setVersion((v) => v + 1)} />}
        </main>
      </div>
    </TooltipProvider>
  );
}
