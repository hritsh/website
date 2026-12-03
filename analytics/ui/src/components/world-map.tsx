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

export function WorldMap({ rows, onSelect }: { rows: Row[]; onSelect: (code: string) => void }) {
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);
  const byCode = useMemo(() => new Map(rows.map((row) => [row.value, row])), [rows]);
  const max = Math.max(1, ...rows.map((row) => row.count));
  const hovered = hover ? byCode.get(hover.code) : undefined;

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Requests by country">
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
              strokeWidth={0.5}
              onMouseMove={(event) => {
                const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
                setHover({ code: shape.code, x: event.clientX - box.left, y: event.clientY - box.top });
              }}
              onClick={() => row && onSelect(shape.code)}
            />
          );
        })}
      </svg>
      {hover && hover.code && (
        <div
          className="pointer-events-none absolute z-10 rounded-md border bg-popover px-3 py-2 text-xs shadow-lg"
          style={{ left: Math.min(hover.x + 12, 9999), top: hover.y + 12 }}
        >
          <div className="font-medium">{flag(hover.code)} {countryName(hover.code)}</div>
          <div className="mt-1 text-muted-foreground tabular">
            {hovered ? `${number(hovered.count)} requests · ${number(hovered.visitors)} IPs` : "No requests"}
          </div>
        </div>
      )}
    </div>
  );
}
