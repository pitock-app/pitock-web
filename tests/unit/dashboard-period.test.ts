import { describe, expect, it } from "vitest";
import {
  granularityOf,
  parseDashboardFilters,
  periodKeys,
  serializeDashboardFilters,
} from "@/features/dashboard/lib/dashboard-period";
import {
  currentRange,
  filtersFromRange,
  periodTitle,
  quickRange,
  shiftRange,
  stepMonths,
} from "@/features/dashboard/lib/dashboard-period";
import { formatDayRange, formatPercentChange, formatPeriodKey } from "@/lib/format";

// 4 ottobre 2026, mattina a Roma.
const now = new Date("2026-10-04T08:00:00Z");

describe("periodo della dashboard", () => {
  it("legge e scrive il periodo nella query string", () => {
    expect(parseDashboardFilters(new URLSearchParams())).toEqual({ period: "this-month" });
    expect(parseDashboardFilters(new URLSearchParams("period=all"))).toEqual({
      period: "this-month",
    });
    const custom = parseDashboardFilters(
      new URLSearchParams("period=custom&from=2026-01-01&to=2026-02-30"),
    );
    expect(custom).toEqual({ period: "custom", from: "2026-01-01" });
    expect(serializeDashboardFilters(custom).toString()).toBe("period=custom&from=2026-01-01");
    expect(serializeDashboardFilters({ period: "this-month" }).toString()).toBe("");
  });

  it("legge e scrive negozio e categoria, scartando le categorie non valide", () => {
    const parsed = parseDashboardFilters(
      new URLSearchParams("period=last-month&store=Lidl&category=alimentari"),
    );
    expect(parsed).toEqual({ period: "last-month", store: "Lidl", category: "alimentari" });
    expect(serializeDashboardFilters(parsed).toString()).toBe(
      "period=last-month&store=Lidl&category=alimentari",
    );
    expect(parseDashboardFilters(new URLSearchParams("category=gioielli&store=%20"))).toEqual({
      period: "this-month",
    });
  });

  it("sceglie mesi o anni e riempie le barre vuote", () => {
    const range = currentRange({ period: "last-12-months" }, now);
    expect(range).toEqual({ from: "2025-11-01", to: "2026-10-31" });
    expect(granularityOf(range)).toBe("month");
    const keys = periodKeys(range, "month")!;
    expect(keys).toHaveLength(12);
    expect(keys[0]).toBe("2025-11");
    expect(keys.at(-1)).toBe("2026-10");
    expect(granularityOf({ from: "2020-01-01", to: "2026-10-04" })).toBe("year");
    expect(granularityOf({})).toBe("year");
    expect(periodKeys({ from: "2020-05-01", to: "2022-01-01" }, "year")).toEqual([
      "2020",
      "2021",
      "2022",
    ]);
    expect(periodKeys({ from: "2026-01-01" }, "month")).toBeNull();
  });

  it("formatta la variazione", () => {
    expect(formatPercentChange(12.345)).toBe("+12,3%");
    expect(formatPercentChange(-25)).toBe("-25%");
    expect(formatPercentChange(0)).toBe("0%");
    expect(formatPeriodKey("2026-10")).toBe("ottobre 2026");
    expect(formatPeriodKey("2026-10", "short")).toBe("ott 26");
    expect(formatPeriodKey("2026")).toBe("2026");
    expect(formatDayRange("2026-09-01", "2026-09-04")).toBe("1–4 set 2026");
    expect(formatDayRange("2025-10-01", "2026-09-30")).toBe("1 ott 2025 – 30 set 2026");
    expect(formatDayRange("2025-01-01", "2025-10-04")).toBe("1 gen – 4 ott 2025");
  });
});

describe("barra del periodo", () => {
  it("scorciatoie: gli ultimi mesi fino a quello in corso", () => {
    expect(quickRange(1, now)).toEqual({ from: "2026-10-01", to: "2026-10-31" });
    expect(quickRange(3, now)).toEqual({ from: "2026-08-01", to: "2026-10-31" });
    expect(quickRange(12, now)).toEqual({ from: "2025-11-01", to: "2026-10-31" });
  });

  it("usa il periodo predefinito quando le date coincidono", () => {
    expect(filtersFromRange(quickRange(1, now), now)).toEqual({ period: "this-month" });
    expect(filtersFromRange(quickRange(12, now), now)).toEqual({ period: "last-12-months" });
    expect(filtersFromRange({ from: "2026-09-01", to: "2026-09-30" }, now)).toEqual({
      period: "last-month",
    });
    expect(filtersFromRange({ from: "2026-05-01", to: "2026-07-31" }, now)).toEqual({
      period: "custom",
      from: "2026-05-01",
      to: "2026-07-31",
    });
  });

  it("le frecce spostano della durata del periodo, senza superare il mese in corso", () => {
    expect(stepMonths({ from: "2026-05-01", to: "2026-07-31" }, -1, now)).toBe(-3);
    expect(stepMonths({ from: "2026-05-01", to: "2026-07-31" }, 1, now)).toBe(3);
    // Il passo avanti si accorcia per fermarsi al mese in corso (ottobre).
    expect(stepMonths({ from: "2026-05-01", to: "2026-09-30" }, 1, now)).toBe(1);
    expect(stepMonths({ from: "2026-10-01", to: "2026-10-31" }, 1, now)).toBe(0);
    expect(stepMonths({ from: "2026-09-05", to: "2026-09-20" }, -1, now)).toBe(-1);
    expect(stepMonths({ from: "2026-09-05" }, -1, now)).toBe(0);
  });

  it("sposta mesi interi e giorni scelti a mano", () => {
    expect(shiftRange({ from: "2026-03-01", to: "2026-03-31" }, 1)).toEqual({
      from: "2026-04-01",
      to: "2026-04-30",
    });
    expect(shiftRange({ from: "2026-01-01", to: "2026-01-31" }, 1)).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(shiftRange({ from: "2026-03-05", to: "2026-03-31" }, -1)).toEqual({
      from: "2026-02-05",
      to: "2026-02-28",
    });
    expect(shiftRange({ from: "2026-01-01", to: "2026-03-31" }, -3)).toEqual({
      from: "2025-10-01",
      to: "2025-12-31",
    });
  });

  it("scrive il titolo del periodo", () => {
    expect(periodTitle({ from: "2026-12-01", to: "2026-12-31" })).toBe("dicembre 2026");
    expect(periodTitle({ from: "2026-10-01", to: "2026-12-31" })).toBe("Ott – Dic 2026");
    expect(periodTitle({ from: "2025-10-01", to: "2026-03-31" })).toBe("Ott 2025 – Mar 2026");
    expect(periodTitle({ from: "2026-12-05", to: "2026-12-20" })).toBe("5 – 20 dic 2026");
    expect(periodTitle({ from: "2026-12-05" })).toBeNull();
  });
});
