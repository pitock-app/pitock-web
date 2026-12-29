import { categories } from "@/lib/api/enums";
import type { StatsQuery } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";
import { formatDayRange, formatPeriodKey, toRomeDateInput } from "@/lib/format";
import {
  daysBetween,
  isDateInput,
  lastDay,
  resolvePeriod,
  shiftMonth,
  ymd,
  type DateRange,
} from "@/lib/period";

/** Periodi della dashboard. */
export const dashboardPeriods = [
  "this-month",
  "last-month",
  "last-12-months",
  "this-year",
  "custom",
] as const;
export type DashboardPeriod = (typeof dashboardPeriods)[number];
type Category = components["schemas"]["Category"];

export type DashboardFilters = {
  period: DashboardPeriod;
  /** Solo con period = "custom" (YYYY-MM-DD). */
  from?: string;
  to?: string;
  /** Filtri globali per negozio (nome esercente) e categoria. */
  store?: string;
  category?: Category;
};

export const defaultDashboardFilters: DashboardFilters = { period: "this-month" };

export function isDashboardPeriod(value: string | null | undefined): value is DashboardPeriod {
  return (dashboardPeriods as readonly string[]).includes(value ?? "");
}

type ParamsLike = { get(name: string): string | null };

const isCategory = (value: string | null): value is Category =>
  (categories as readonly string[]).includes(value ?? "");

/** Periodo e filtri dalla query string; i valori non validi tornano al predefinito. */
export function parseDashboardFilters(params: ParamsLike): DashboardFilters {
  const param = params.get("period");
  const period = isDashboardPeriod(param) ? param : defaultDashboardFilters.period;
  const store = params.get("store")?.trim().slice(0, 200);
  const category = params.get("category");
  const dimensions = {
    ...(store ? { store } : {}),
    ...(isCategory(category) ? { category } : {}),
  };
  if (period !== "custom") return { period, ...dimensions };
  const from = params.get("from");
  const to = params.get("to");
  return {
    period,
    ...(isDateInput(from) ? { from } : {}),
    ...(isDateInput(to) ? { to } : {}),
    ...dimensions,
  };
}

/** Query string del periodo e dei filtri, senza i valori predefiniti. */
export function serializeDashboardFilters(filters: DashboardFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.period !== defaultDashboardFilters.period) params.set("period", filters.period);
  if (filters.period === "custom") {
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  }
  if (filters.store) params.set("store", filters.store);
  if (filters.category) params.set("category", filters.category);
  return params;
}

/** Vero se l'intervallo personalizzato ha la data finale prima di quella iniziale. */
export function isRangeInvalid(filters: DashboardFilters): boolean {
  return filters.period === "custom" && !!filters.from && !!filters.to && filters.from > filters.to;
}

export function currentRange(filters: DashboardFilters, now: Date = new Date()): DateRange {
  return resolvePeriod(filters.period, filters, now);
}

/** Oltre due anni (o senza data iniziale) le barre sono per anno, altrimenti per mese. */
export function granularityOf(range: DateRange): NonNullable<StatsQuery["granularity"]> {
  if (!range.from) return "year";
  const to = range.to ?? toRomeDateInput();
  return daysBetween(range.from, to) > 731 ? "year" : "month";
}

/**
 * Chiavi delle barre ("2026-10" o "2026") dall'inizio alla fine del periodo, anche senza spese.
 * Null se il periodo non ha entrambe le date: allora valgono solo quelle della risposta.
 */
export function periodKeys(range: DateRange, granularity: StatsQuery["granularity"]) {
  if (!range.from || !range.to || range.from > range.to) return null;
  const [fromYear, fromMonth] = range.from.split("-").map(Number);
  const [toYear, toMonth] = range.to.split("-").map(Number);
  if (granularity === "year") {
    return Array.from({ length: toYear - fromYear + 1 }, (_, index) => String(fromYear + index));
  }
  const count = (toYear - fromYear) * 12 + (toMonth - fromMonth) + 1;
  return Array.from({ length: count }, (_, index) => {
    const { year, month } = shiftMonth(fromYear, fromMonth, index);
    return ymd(year, month, 1).slice(0, 7);
  });
}

const monthIndex = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;

/** Mesi di calendario toccati dall'intervallo, estremi compresi (almeno 1). */
export function monthsSpanned({ from, to }: Required<DateRange>): number {
  return Math.max(1, monthIndex(to) - monthIndex(from) + 1);
}

/** Vero se l'intervallo va dal primo all'ultimo giorno di uno o più mesi. */
export function isWholeMonths({ from, to }: Required<DateRange>): boolean {
  const [toYear, toMonth] = to.split("-").map(Number);
  return from.endsWith("-01") && to === ymd(toYear, toMonth, lastDay(toYear, toMonth));
}

const hasBoth = (range: DateRange): range is Required<DateRange> =>
  Boolean(range.from && range.to && range.from <= range.to);

/** Ultimi `count` mesi fino al mese in corso compreso ("1 mese", "3 mesi", "6 mesi", "1 anno"). */
export function quickRange(count: number, now: Date = new Date()): Required<DateRange> {
  const [year, month] = toRomeDateInput(now).split("-").map(Number);
  const start = shiftMonth(year, month, 1 - count);
  return { from: ymd(start.year, start.month, 1), to: ymd(year, month, lastDay(year, month)) };
}

/** Periodo per le due date: se coincide con un periodo predefinito si usa quello. */
export function filtersFromRange(range: DateRange, now: Date = new Date()): DashboardFilters {
  for (const period of ["this-month", "last-month", "last-12-months", "this-year"] as const) {
    const preset = resolvePeriod(period, {}, now);
    if (preset.from === range.from && preset.to === range.to) return { period };
  }
  return {
    period: "custom",
    ...(range.from ? { from: range.from } : {}),
    ...(range.to ? { to: range.to } : {}),
  };
}

/**
 * Di quanti mesi spostano le frecce: la durata del periodo (almeno un mese). Avanti non supera
 * mai il mese in corso, quindi il passo si accorcia; zero o meno vuol dire che non si può.
 */
export function stepMonths(range: DateRange, direction: -1 | 1, now: Date = new Date()): number {
  if (!hasBoth(range)) return 0;
  const size = monthsSpanned(range);
  if (direction === -1) return -size;
  return Math.min(size, monthIndex(toRomeDateInput(now)) - monthIndex(range.to));
}

/** Intervallo spostato di `delta` mesi (negativo = indietro), con i giorni limitati al mese. */
export function shiftRange(range: Required<DateRange>, delta: number): Required<DateRange> {
  const move = (day: string) => {
    const [year, month, date] = day.split("-").map(Number);
    return { ...shiftMonth(year, month, delta), date };
  };
  const from = move(range.from);
  const to = move(range.to);
  if (isWholeMonths(range)) {
    return {
      from: ymd(from.year, from.month, 1),
      to: ymd(to.year, to.month, lastDay(to.year, to.month)),
    };
  }
  return {
    from: ymd(from.year, from.month, Math.min(from.date, lastDay(from.year, from.month))),
    to: ymd(to.year, to.month, Math.min(to.date, lastDay(to.year, to.month))),
  };
}

const shortMonth = (key: string) => {
  const text = formatPeriodKey(key, "short");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Titolo del periodo: "Dicembre 2026" per un mese, "Ott – Dic 2026" per più mesi interi,
 * "5 – 20 dic 2026" per giorni scelti a mano. Null se mancano le date.
 */
export function periodTitle(range: DateRange): string | null {
  if (!hasBoth(range)) return null;
  if (isWholeMonths(range)) {
    const from = range.from.slice(0, 7);
    const to = range.to.slice(0, 7);
    if (from === to) return formatPeriodKey(to);
    const [fromLabel, toLabel] = [shortMonth(from), shortMonth(to)];
    // "Dic 26" → "Dic 2026": l'anno si scrive per intero.
    const year = (key: string) => key.slice(0, 4);
    const bare = (label: string) => label.replace(/\s?\d{2}$/, "");
    return year(from) === year(to)
      ? `${bare(fromLabel)} – ${bare(toLabel)} ${year(to)}`
      : `${bare(fromLabel)} ${year(from)} – ${bare(toLabel)} ${year(to)}`;
  }
  return formatDayRange(range.from, range.to)
    .replace("–", " – ")
    .replace(/\s+–\s+/, " – ");
}
