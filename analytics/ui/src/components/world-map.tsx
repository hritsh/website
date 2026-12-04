import { useMemo, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { FeatureCollection, Geometry } from "geojson";
import world from "world-atlas/countries-110m.json";
import codes from "i18n-iso-countries/codes.json";
import { countryName, flag, number, type Row } from "@/lib/api";

const numericToAlpha = new Map((codes as string[][]).map(([alpha2, , numeric]) => [numeric, alpha2]));
const countries = feature(world as never, (world as never as { objects: { countries: never } }).objects.countries) as unknown as
  FeatureCollection<Geometry, { name: string }>;
const width = 960;
const height = 470;
const projection = geoEqualEarth().fitExtent([[4, 4], [width - 4, height - 4]], { type: "Sphere" });
const path = geoPath(projection);
const shapes = countries.features
  .filter((f) => f.properties.name !== "Antarctica")
  .map((f) => ({ code: numericToAlpha.get(String(f.id).padStart(3, "0")) ?? "", d: path(f) ?? "", name: f.properties.name }));
const sphere = path({ type: "Sphere" }) ?? "";

export type MapPoint = { id: string; lat: number; lon: number; weight: number; title: string; lines: string[]; tone?: "muted" };

export function WorldMap({ rows = [], onSelect, points, selected, onPoint, compact }: {
  rows?: Row[]; onSelect?: (code: string) => void;
  points?: MapPoint[]; selected?: string; onPoint?: (id: string) => void; compact?: boolean;
}) {
  const [hover, setHover] = useState<{ code?: string; point?: MapPoint; x: number; y: number; width: number } | null>(null);
  const byCode = useMemo(() => new Map(rows.map((row) => [row.value, row])), [rows]);
  const max = Math.max(1, ...rows.map((row) => row.count));
  const maxWeight = Math.max(1, ...(points ?? []).map((p) => p.weight));
  const hovered = hover?.code ? byCode.get(hover.code) : undefined;
  const place = (event: React.MouseEvent<SVGElement>) => {
    const box = (event.currentTarget as SVGElement).ownerSVGElement!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, width: box.width };
  };
  const projected = useMemo(() => (points ?? [])
    .map((p) => ({ ...p, xy: projection([p.lon, p.lat]) }))
    .filter((p): p is MapPoint & { xy: [number, number] } => !!p.xy)
    // Draw large dots first so small ones stay clickable on top.
    .sort((a, b) => b.weight - a.weight), [points]);
  // Zoom to the dots, keeping the map's 2:1 shape and at least a region-sized window.
  const view = useMemo(() => {
    if (!projected.length) return { x: 0, y: 0, w: width, h: height };
    const xs = projected.map((p) => p.xy[0]), ys = projected.map((p) => p.xy[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const w = Math.min(width, Math.max(compact ? 320 : 280, (Math.max(...xs) - Math.min(...xs)) * 1.35, (Math.max(...ys) - Math.min(...ys)) * 1.35 * (width / height)));
    const h = w * (height / width);
    return { x: Math.max(0, Math.min(width - w, cx - w / 2)), y: Math.max(0, Math.min(height - h, cy - h / 2)), w, h };
  }, [projected, compact]);
  const scale = view.w / width;

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} className="h-auto w-full" role="img" aria-label={points ? "Visitor locations" : "Requests by country"}>
        <path d={sphere} className="fill-muted/20" />
        {shapes.map((shape, index) => {
          const row = byCode.get(shape.code);
          const intensity = row ? 0.18 + 0.82 * (Math.log(row.count + 1) / Math.log(max + 1)) : 0;
          return (
            <path
              key={index}
              d={shape.d}
              className={row ? "cursor-pointer stroke-background transition-opacity hover:opacity-80" : "fill-muted stroke-background"}
              style={row ? { fill: "var(--chart-1)", fillOpacity: intensity } : undefined}
              strokeWidth={0.5 * scale}
              onMouseMove={(event) => !points && setHover({ code: shape.code, ...place(event) })}
              onClick={() => row && onSelect?.(shape.code)}
            />
          );
        })}
        {projected.map((point) => {
          const radius = ((compact ? 5 : 4) + 9 * Math.sqrt(point.weight / maxWeight)) * Math.max(scale, 0.35);
          const active = selected === point.id;
          const color = point.tone === "muted" ? "var(--muted-foreground)" : "var(--chart-5)";
          return (
            <g
              key={point.id}
              transform={`translate(${point.xy[0]} ${point.xy[1]})`}
              className="cursor-pointer"
              onMouseMove={(event) => setHover({ point, ...place(event) })}
              onClick={() => onPoint?.(point.id)}
            >
              {active && <circle r={radius * 1.6} fill="none" stroke={color} strokeWidth={1.5 * scale} className="animate-pulse" />}
              <circle r={radius} fill={color} fillOpacity={active ? 0.9 : 0.55} stroke="var(--background)" strokeWidth={1.5 * scale} />
              <circle r={radius * 0.3} fill="var(--background)" />
            </g>
          );
        })}
      </svg>
      {hover && (hover.code || hover.point) && (
        <div
          className="pointer-events-none absolute z-10 max-w-64 rounded-md border bg-popover px-3 py-2 text-xs shadow-lg"
          style={{ left: Math.max(0, Math.min(hover.x + 12, hover.width - 260)), top: hover.y + 12 }}
        >
          {hover.point ? (
            <>
              <div className="font-medium">{hover.point.title}</div>
              {hover.point.lines.map((line, i) => <div key={i} className="mt-0.5 truncate text-muted-foreground tabular">{line}</div>)}
            </>
          ) : (
            <>
              <div className="font-medium">{flag(hover.code!)} {countryName(hover.code!)}</div>
              <div className="mt-1 text-muted-foreground tabular">
                {hovered ? `${number(hovered.count)} requests · ${number(hovered.visitors)} IPs` : "No requests"}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
