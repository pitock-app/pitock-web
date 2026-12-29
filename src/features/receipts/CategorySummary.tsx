import type { components } from "@/lib/api/schema";
import { formatCurrency } from "@/lib/format";
import { it } from "@/lib/i18n/it";
import { Group } from "./ios";

type Extraction = components["schemas"]["ExtractionDetail"];

const t = it.receipt.summary;

/** Importo di una riga come nella dashboard: importo, oppure prezzo × quantità. */
const lineAmount = (i: Extraction["items"][number]) =>
  i.amount ?? (i.unitPrice !== null ? i.unitPrice * (i.quantity ?? 1) : 0);

/** Totali per categoria delle righe; le righe senza categoria seguono quella dello scontrino. */
export function categoryTotals(
  extraction: Extraction,
): { key: string; label: string; total: number }[] {
  const byKey = new Map<string, number>();
  for (const item of extraction.items) {
    const key = item.category ?? extraction.category ?? "";
    byKey.set(key, (byKey.get(key) ?? 0) + lineAmount(item));
  }
  return [...byKey.entries()]
    .map(([key, total]) => ({
      key,
      label: key ? it.categories[key as keyof typeof it.categories] : t.noCategory,
      total: Math.round(total * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total);
}

/** Riepilogo in sola lettura: quanto pesa ogni categoria sullo scontrino. */
export function CategorySummary({ extraction }: { extraction: Extraction }) {
  const rows = categoryTotals(extraction);
  if (rows.length === 0) return null;
  const sum = rows.reduce((s, r) => s + Math.max(r.total, 0), 0) || 1;
  return (
    <section aria-labelledby="by-category" className="flex flex-col gap-3.5">
      <h2 id="by-category" className="px-1 text-[22px] leading-7 font-bold tracking-tight">
        {t.byCategory}
      </h2>
      <Group data-testid="category-summary">
        <ul className="m-0 list-none p-0">
          {rows.map((row) => (
            <li
              key={row.key}
              className="border-border ml-4 flex min-h-[52px] items-center gap-3 border-t pr-4 first:border-t-0"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1.5 py-2">
                <span className="text-base">{row.label}</span>
                <span aria-hidden className="bg-muted h-1.5 overflow-hidden rounded-full">
                  <span
                    className="bg-brand block h-full rounded-full"
                    style={{
                      width: `${Math.max(2, Math.round((Math.max(row.total, 0) / sum) * 100))}%`,
                    }}
                  />
                </span>
              </span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(row.total, extraction.currency)}
              </span>
            </li>
          ))}
        </ul>
      </Group>
    </section>
  );
}
