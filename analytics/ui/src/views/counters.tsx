import { useEffect, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api, number, type Counter } from "@/lib/api";

const META: Record<string, { title: string; description: string }> = {
  homepage: { title: "Homepage hits", description: "GET / on hritish.com with a 2xx response." },
  lastfm: { title: "Last.fm redirects", description: "GET / on lastfm.hritish.com that redirected." },
};

export function Counters({ counters, onSaved }: { counters?: Record<string, Counter>; onSaved: () => void }) {
  if (!counters) return null;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Public counters</h2>
        <p className="text-sm text-muted-foreground">
          Control what the counters on <a className="underline underline-offset-4" href="https://hritish.com" target="_blank" rel="noreferrer">hritish.com <ExternalLink className="inline size-3" /></a> show.
          Bounds and offset change only the displayed number; archived totals stay untouched.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Object.entries(counters).map(([metric, counter]) => (
          <CounterCard key={metric} metric={metric} counter={counter} onSaved={onSaved} />
        ))}
      </div>
    </div>
  );
}

function CounterCard({ metric, counter, onSaved }: { metric: string; counter: Counter; onSaved: () => void }) {
  const [form, setForm] = useState({
    enabled: counter.enabled, minimum: String(counter.minimum), maximum: counter.maximum == null ? "" : String(counter.maximum), offset: String(counter.offset),
  });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | string>("idle");
  useEffect(() => setForm({
    enabled: counter.enabled, minimum: String(counter.minimum), maximum: counter.maximum == null ? "" : String(counter.maximum), offset: String(counter.offset),
  }), [counter]);

  const minimum = Number(form.minimum || 0), offset = Number(form.offset || 0);
  const maximum = form.maximum === "" ? null : Number(form.maximum);
  let preview = counter.actual == null ? null : Math.max(minimum, counter.actual + offset);
  if (preview != null && maximum != null) preview = Math.min(maximum, preview);
  const dirty = form.enabled !== counter.enabled || minimum !== counter.minimum || maximum !== counter.maximum || offset !== counter.offset;

  async function save() {
    setStatus("saving");
    try {
      await api(`/api/display`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metric, enabled: form.enabled, minimum, maximum, offset }),
      });
      setStatus("saved");
      onSaved();
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{META[metric]?.title ?? metric}</CardTitle>
        <CardDescription>{META[metric]?.description}</CardDescription>
        <CardAction className="flex items-center gap-2">
          <Label htmlFor={`${metric}-enabled`} className="text-xs text-muted-foreground">Show on homepage</Label>
          <Switch id={`${metric}-enabled`} checked={form.enabled} onCheckedChange={(enabled) => setForm({ ...form, enabled })} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4 rounded-lg border bg-muted/30 p-4">
          <div>
            <div className="text-xs text-muted-foreground">Visitors will see</div>
            <div className="mt-1 font-mono text-3xl tracking-[0.15em] tabular">{preview == null ? "——————" : String(preview).padStart(6, "0")}</div>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <div>Actual</div>
            <div className="text-base font-medium text-foreground tabular">{number(counter.actual)}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Minimum" value={form.minimum} onChange={(minimum) => setForm({ ...form, minimum })} />
          <Field label="Maximum" value={form.maximum} placeholder="None" onChange={(maximum) => setForm({ ...form, maximum })} />
          <Field label="Offset" value={form.offset} onChange={(offset) => setForm({ ...form, offset })} allowNegative />
        </div>
      </CardContent>
      <CardFooter className="justify-between border-t">
        <span className="text-xs text-muted-foreground">
          {status === "saved" ? "Saved. The homepage updates within a minute." : status !== "idle" && status !== "saving" ? <span className="text-destructive">{status}</span> : form.enabled ? "Visible on the homepage." : "Hidden from the homepage."}
        </span>
        <Button size="sm" disabled={!dirty || status === "saving"} onClick={save}>
          {status === "saving" && <Loader2 className="animate-spin" />} Save
        </Button>
      </CardFooter>
    </Card>
  );
}

function Field({ label, value, onChange, placeholder, allowNegative }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; allowNegative?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        inputMode="numeric"
        value={value}
        placeholder={placeholder}
        className="font-mono tabular"
        onChange={(e) => (allowNegative ? /^-?\d*$/ : /^\d*$/).test(e.target.value) && onChange(e.target.value)}
      />
    </div>
  );
}
