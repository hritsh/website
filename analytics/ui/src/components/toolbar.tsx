import { useState } from "react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import { CalendarIcon, Check, ChevronDown, Filter as FilterIcon, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { displayValue, FILTER_LABELS, type Filter, type Range, type Row, type State, type Traffic } from "@/lib/api";
import { cn } from "@/lib/utils";

const RANGE_LABELS: Record<Range, string> = {
  "1h": "Last hour", "24h": "Last 24 hours", "7d": "Last 7 days", "30d": "Last 30 days", all: "All time", custom: "Custom",
};

type Props = {
  state: State;
  update: (patch: Partial<State>) => void;
  breakdowns?: Record<string, Row[]>;
  loading: boolean;
  refresh: () => void;
};

export function Toolbar({ state, update, breakdowns, loading, refresh }: Props) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [dates, setDates] = useState<DateRange | undefined>(
    state.from && state.to ? { from: new Date(state.from), to: new Date(state.to) } : undefined,
  );
  const rangeLabel = state.range === "custom" && state.from && state.to
    ? `${format(new Date(state.from), "MMM d")} – ${format(new Date(state.to), "MMM d")}`
    : RANGE_LABELS[state.range];

  const removeFilter = (filter: Filter) =>
    update({ filters: state.filters.filter((f) => !(f.key === filter.key && f.value === filter.value)) });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 gap-2">
              <CalendarIcon className="size-4 text-muted-foreground" />
              {rangeLabel}
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            <DropdownMenuRadioGroup
              value={state.range}
              onValueChange={(value) => value === "custom" ? setCalendarOpen(true) : update({ range: value as Range })}
            >
              {(Object.keys(RANGE_LABELS) as Range[]).map((range) => (
                <DropdownMenuRadioItem key={range} value={range}>{range === "custom" ? "Custom range…" : RANGE_LABELS[range]}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild><span /></PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar mode="range" numberOfMonths={2} selected={dates} onSelect={setDates} disabled={{ after: new Date() }} />
            <div className="flex justify-end gap-2 border-t p-3">
              <Button variant="ghost" size="sm" onClick={() => setCalendarOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                disabled={!dates?.from || !dates?.to}
                onClick={() => {
                  const to = new Date(dates!.to!);
                  to.setHours(23, 59, 59, 999);
                  update({ range: "custom", from: dates!.from!.toISOString(), to: to.toISOString() });
                  setCalendarOpen(false);
                }}
              >Apply</Button>
            </div>
          </PopoverContent>
        </Popover>

        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={state.traffic}
          onValueChange={(value) => value && update({ traffic: value as Traffic })}
          className="h-9 max-w-full overflow-x-auto"
        >
          <ToggleGroupItem value="all" className="h-9 px-3">All traffic</ToggleGroupItem>
          <ToggleGroupItem value="humans" className="h-9 px-3">Humans</ToggleGroupItem>
          <ToggleGroupItem value="bots" className="h-9 px-3">Bots</ToggleGroupItem>
          <ToggleGroupItem value="probes" className="h-9 px-3">Scanners</ToggleGroupItem>
        </ToggleGroup>

        <AddFilter breakdowns={breakdowns} onAdd={(filter) => update({ filters: [...state.filters.filter((f) => f.key !== filter.key || f.value !== filter.value), filter] })} />

        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" className="size-9" onClick={refresh} aria-label="Refresh">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {state.filters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {state.filters.map((filter) => (
            <span key={`${filter.key}:${filter.value}`} className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-card pl-3 pr-1 text-xs">
              <span className="text-muted-foreground">{FILTER_LABELS[filter.key]}</span>
              <button
                className="font-medium text-muted-foreground hover:text-foreground"
                onClick={() => update({ filters: state.filters.map((f) => f === filter ? { ...f, negate: !f.negate } : f) })}
                title="Toggle is / is not"
              >{filter.negate ? "is not" : "is"}</button>
              <span className="max-w-64 truncate font-medium">{displayValue(filter.key, filter.value)}</span>
              <button className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => removeFilter(filter)} aria-label="Remove filter">
                <X className="size-3" />
              </button>
            </span>
          ))}
          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => update({ filters: [] })}>Clear all</Button>
        </div>
      )}
    </div>
  );
}

function AddFilter({ breakdowns, onAdd }: { breakdowns?: Record<string, Row[]>; onAdd: (filter: Filter) => void }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const [text, setText] = useState("");
  const options = key ? breakdowns?.[key] ?? [] : [];

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setKey(null); setText(""); } }}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 gap-2">
          <FilterIcon className="size-4 text-muted-foreground" /> Filter
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        <Command>
          <CommandInput
            placeholder={key ? `${FILTER_LABELS[key]} is…` : "Filter by…"}
            value={text}
            onValueChange={setText}
          />
          <CommandList>
            <CommandEmpty>
              {key && text ? (
                <button className="w-full px-2 text-left text-sm" onClick={() => { onAdd({ key, value: text }); setOpen(false); }}>
                  Use “{text}”
                </button>
              ) : "No matches."}
            </CommandEmpty>
            {!key ? (
              <CommandGroup heading="Dimension">
                {Object.entries(FILTER_LABELS).map(([name, label]) => (
                  <CommandItem key={name} onSelect={() => { setKey(name); setText(""); }}>{label}</CommandItem>
                ))}
              </CommandGroup>
            ) : (
              <CommandGroup heading={FILTER_LABELS[key]}>
                {text && !options.some((o) => o.value === text) && (
                  <CommandItem value={`__custom ${text}`} onSelect={() => { onAdd({ key, value: text }); setOpen(false); }}>
                    <Check className="opacity-0" /> Use “{text}”
                  </CommandItem>
                )}
                {options.map((option) => (
                  <CommandItem key={option.value} value={`${option.value} ${displayValue(key, option.value)}`} onSelect={() => { onAdd({ key, value: option.value }); setOpen(false); }}>
                    <span className="truncate">{displayValue(key, option.value)}</span>
                    <span className="ml-auto text-xs text-muted-foreground tabular">{option.count.toLocaleString()}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
