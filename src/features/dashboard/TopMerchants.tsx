"use client";

import { formatShare } from "@/lib/format";
import { it } from "@/lib/i18n/it";
import { useUrlParam } from "@/lib/navigation";
import { BarList } from "./BarList";
import { ChartCard, NoData, shareOf } from "./ChartCard";
import { LineDrill } from "./LineDrill";
import { NEUTRAL } from "./lib/colors";
import type { CategoryLine, Summary } from "./lib/dataset";

const t = it.dashboard;

type TopMerchantsProps = {
  rows: Summary["topMerchants"];
  withoutMerchant: Summary["withoutMerchant"];
  total: number;
  colorOf(store: string): string;
  /** Voci di spesa del periodo: al clic su un esercente si vedono le sue. */
  lines: CategoryLine[];
};

// Chiave degli scontrini senza esercente, anche nell'URL.
const WITHOUT = "__senza-esercente__";

/**
 * Esercenti per spesa, i primi 10 con "Mostra tutti", nel colore di ogni negozio. In fondo,
 * in grigio, gli scontrini senza esercente: così le righe sommano al totale del periodo.
 */
export function TopMerchants({ rows, withoutMerchant, total, colorOf, lines }: TopMerchantsProps) {
  // L'esercente aperto sta nell'URL: lo si ritrova tornando da uno scontrino.
  const drill = useUrlParam("merchant");
  const active =
    drill.value === WITHOUT
      ? withoutMerchant
        ? WITHOUT
        : null
      : rows.some((row) => row.merchantName === drill.value)
        ? drill.value
        : null;
  const detail = (nReceipts: number, amount: number) =>
    `${t.receipts(nReceipts)} · ${formatShare(shareOf(amount, total))}`;
  return (
    <ChartCard
      id="top-merchants"
      title={t.topMerchantsTitle}
      description={
        active
          ? t.merchantDrill.purchasesOf(active === WITHOUT ? t.withoutMerchant : active)
          : t.topMerchantsDescription
      }
    >
      {rows.length === 0 && !withoutMerchant ? (
        <NoData>{t.noData}</NoData>
      ) : active ? (
        <LineDrill
          lines={lines.filter((line) => (line.merchant ?? WITHOUT) === active)}
          color={active === WITHOUT ? NEUTRAL : colorOf(active)}
          backLabel={t.merchantDrill.back}
          onBack={drill.close}
          testId="merchant-purchases-total"
          edit="merchant"
        />
      ) : (
        <BarList
          id="top-merchants"
          onSelect={drill.open}
          rows={[
            ...rows.map((row) => ({
              key: row.merchantName,
              label: row.merchantName,
              value: row.total,
              color: colorOf(row.merchantName),
              detail: detail(row.nReceipts, row.total),
            })),
            ...(withoutMerchant
              ? [
                  {
                    key: WITHOUT,
                    label: t.withoutMerchant,
                    value: withoutMerchant.total,
                    color: NEUTRAL,
                    detail: detail(withoutMerchant.nReceipts, withoutMerchant.total),
                  },
                ]
              : []),
          ]}
        />
      )}
      {!active && rows.length > 0 && (
        <p className="text-muted-foreground text-xs">{t.merchantDrill.hint}</p>
      )}
    </ChartCard>
  );
}
