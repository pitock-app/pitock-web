"use client";

import { ChevronLeft, ChevronRight, ListFilter } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Field } from "@/components/form";
import { Input } from "@/components/ui/input";
import { categories } from "@/lib/api/enums";
import { it } from "@/lib/i18n/it";
import { cn } from "@/lib/utils";
import {
  currentRange,
  filtersFromRange,
  periodTitle,
  quickRange,
  shiftRange,
  stepMonths,
  type DashboardFilters,
} from "./lib/dashboard-period";
import type { Category } from "./lib/products";

const t = it.dashboard;
const f = t.filters;
const QUICK_RANGES = [1, 3, 6, 12] as const;

const arrowClass =
  "text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-40";
const selectClass =
  "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full min-w-0 rounded-xl border px-3 text-sm outline-none focus-visible:ring-[3px]";
const dateClass = "bg-card h-11 w-full min-w-0 rounded-xl border-input";

type Draft = { from?: string; to?: string; store?: string; category?: Category };

type PeriodBarProps = {
  value: DashboardFilters;
  /** Negozi del periodo, per il select. */
  stores: string[];
  onChange(next: DashboardFilters): void;
};

/**
 * Barra del periodo (frecce + titolo) e pulsante "Filtri" con il pannello a tendina. Le scelte
 * nel pannello sono una bozza: i dati cambiano solo con "Applica".
 */
export function PeriodBar({ value, stores, onChange }: PeriodBarProps) {
  const range = currentRange(value);
  const title = periodTitle(range) ?? t.customDates;
  const previous = stepMonths(range, -1);
  const next = stepMonths(range, 1);
  const activeFilters = (value.store ? 1 : 0) + (value.category ? 1 : 0);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({});
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstControl = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const storeId = useId();
  const categoryId = useId();

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  };

  // Un clic fuori dal pannello e dal pulsante lo chiude e scarta la bozza.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // All'apertura il focus va al primo controllo del pannello.
  useEffect(() => {
    if (open) firstControl.current?.focus();
  }, [open]);

  const toggle = () => {
    if (open) return close(true);
    setDraft({ from: range.from, to: range.to, store: value.store, category: value.category });
    setOpen(true);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      close(true);
    }
  };

  const move = (direction: -1 | 1) => {
    const delta = stepMonths(range, direction);
    if (delta === 0 || !range.from || !range.to) return;
    const moved = shiftRange({ from: range.from, to: range.to }, delta);
    onChange({ ...filtersFromRange(moved), ...dimensionsOf(value) });
  };

  const invalid = Boolean(draft.from && draft.to && draft.from > draft.to);
  const quickIndex = QUICK_RANGES.findIndex((count) => {
    const quick = quickRange(count);
    return draft.from === quick.from && draft.to === quick.to;
  });
  const stores_ = draft.store && !stores.includes(draft.store) ? [draft.store, ...stores] : stores;

  const apply = () => {
    if (invalid) return;
    onChange({
      ...filtersFromRange({ from: draft.from, to: draft.to }),
      ...dimensionsOf(draft),
    });
    close(true);
  };
  const clear = () => setDraft({ ...quickRange(1) });

  return (
    <div
      ref={root}
      className="relative flex items-center justify-between gap-2"
      onKeyDown={onKeyDown}
    >
      <div className="flex min-w-0 items-center">
        <button
          type="button"
          aria-label={t.bar.previous}
          disabled={previous === 0}
          onClick={() => move(-1)}
          className={arrowClass}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <h1
          data-testid="period-summary"
          className="min-w-0 truncate text-[21px] leading-7 font-bold tracking-tight whitespace-nowrap first-letter:uppercase"
        >
          {title}
        </h1>
        <button
          type="button"
          aria-label={t.bar.next}
          disabled={next <= 0}
          onClick={() => move(1)}
          className={arrowClass}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="bg-card text-foreground focus-visible:ring-ring inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[15px] font-medium outline-none focus-visible:ring-2"
      >
        <ListFilter className="size-[18px]" aria-hidden />
        {activeFilters > 0 ? `${f.label} · ${activeFilters}` : f.label}
      </button>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={f.label}
          className="bg-card absolute top-full right-0 z-20 mt-2 flex w-full max-w-[600px] flex-col gap-4 rounded-[20px] border p-5 shadow-[0_18px_48px_rgb(30_41_59/0.22)]"
        >
          <div
            role="group"
            aria-label={t.quickRanges}
            className="bg-muted grid grid-cols-4 gap-1 rounded-[26px] p-1 text-sm"
          >
            {QUICK_RANGES.map((count, index) => (
              <button
                key={count}
                ref={index === 0 ? firstControl : undefined}
                type="button"
                aria-pressed={quickIndex === index}
                onClick={() => setDraft((previous) => ({ ...previous, ...quickRange(count) }))}
                className={cn(
                  "focus-visible:ring-ring h-11 rounded-full px-2 whitespace-nowrap outline-none focus-visible:ring-2",
                  quickIndex === index
                    ? "bg-background text-foreground font-bold shadow-sm"
                    : "text-muted-foreground hover:text-foreground font-normal",
                )}
              >
                {t.quick[count]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field id={`${panelId}-from`} label={t.from}>
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  className={dateClass}
                  value={draft.from ?? ""}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, from: event.target.value || undefined }))
                  }
                />
              )}
            </Field>
            <Field id={`${panelId}-to`} label={t.to} error={invalid ? t.rangeInvalid : undefined}>
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  className={dateClass}
                  value={draft.to ?? ""}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, to: event.target.value || undefined }))
                  }
                />
              )}
            </Field>
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor={storeId} className="text-sm font-medium">
                {f.store}
              </label>
              <select
                id={storeId}
                className={selectClass}
                value={draft.store ?? ""}
                onChange={(event) =>
                  setDraft((previous) => ({ ...previous, store: event.target.value || undefined }))
                }
              >
                <option value="">{f.allStores}</option>
                {stores_.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor={categoryId} className="text-sm font-medium">
                {f.category}
              </label>
              <select
                id={categoryId}
                className={selectClass}
                value={draft.category ?? ""}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    category: (event.target.value || undefined) as Category | undefined,
                  }))
                }
              >
                <option value="">{f.allCategories}</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {it.categories[category]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={clear}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring h-11 rounded-full px-2 text-sm outline-none focus-visible:ring-2"
            >
              {f.clear}
            </button>
            <button
              type="button"
              disabled={invalid}
              onClick={apply}
              className="bg-primary text-primary-foreground focus-visible:ring-ring h-11 rounded-full px-6 text-[15px] font-medium outline-none focus-visible:ring-2 disabled:opacity-50"
            >
              {f.apply}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const dimensionsOf = ({ store, category }: { store?: string; category?: Category }) => ({
  ...(store ? { store } : {}),
  ...(category ? { category } : {}),
});
