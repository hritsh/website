import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import type { Sort } from "@/lib/api";
import { cn } from "@/lib/utils";

/** A table header that sorts by `id`. Clicking the active column flips the direction. */
export function SortHead({ id, sort, setSort, children, className, initial = "desc" }: {
  id: string; sort: Sort; setSort: (sort: Sort) => void; children: React.ReactNode; className?: string; initial?: Sort["dir"];
}) {
  const active = sort.key === id;
  const Icon = !active ? ChevronsUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead className={className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => setSort({ key: id, dir: active ? (sort.dir === "asc" ? "desc" : "asc") : initial })}
        className={cn(
          "-mx-1.5 inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-accent hover:text-foreground",
          className?.includes("text-right") && "flex-row-reverse",
          active && "text-foreground",
        )}
      >
        {children}
        <Icon className={cn("size-3.5", !active && "opacity-40")} />
      </button>
    </TableHead>
  );
}

export function compareBy<T>(sort: Sort, value: (row: T, key: string) => string | number | null | undefined) {
  return (a: T, b: T) => {
    const x = value(a, sort.key) ?? "";
    const y = value(b, sort.key) ?? "";
    const result = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
    return sort.dir === "asc" ? result : -result;
  };
}
