"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useId, useState } from "react";
import { ErrorState } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage, isApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { formatCurrency, formatDate } from "@/lib/format";
import { it } from "@/lib/i18n/it";
import { routes } from "@/lib/routes";
import { AccountFlow } from "./AccountFlow";
import { useCategorize, useReconciliation } from "./hooks/useReconciliation";

const t = it.reconciliation;
type Row = components["schemas"]["Reconciliation"]["transactions"][number];

/** Totali del periodo, spese senza scontrino ed elenco completo con l'esito di ogni movimento. */
export function ReconciliationSummary({ accountIds }: { accountIds: string[] }) {
  const id = useId();
  // Vuoti = periodo di default del backend (ultimi 90 giorni).
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const query = useReconciliation({ ...(from ? { from } : {}), ...(to ? { to } : {}) });
  const data = query.data;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3">
        <div>
          <CardTitle>{t.summaryTitle}</CardTitle>
          <p className="text-muted-foreground text-sm">{t.summaryDescription}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-from`}>{t.from}</Label>
            <Input
              id={`${id}-from`}
              type="date"
              className="h-11"
              value={from || data?.from || ""}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-to`}>{t.to}</Label>
            <Input
              id={`${id}-to`}
              type="date"
              className="h-11"
              value={to || data?.to || ""}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {query.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : query.isError ? (
          <ErrorState onRetry={() => void query.refetch()} />
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile
                label={t.totals.spending}
                value={query.data.totals.spending}
                hint={t.totals.spendingHint}
              />
              <Tile label={t.totals.receipts} value={query.data.totals.receipts} />
              <Tile label={t.totals.uncovered} value={query.data.totals.uncovered} />
              <Tile
                label={t.totals.excluded}
                value={
                  query.data.totals.transfers +
                  query.data.totals.settlements +
                  query.data.totals.duplicates
                }
                hint={t.totals.excludedHint(
                  formatCurrency(query.data.totals.transfers),
                  formatCurrency(query.data.totals.settlements),
                  formatCurrency(query.data.totals.duplicates),
                )}
              />
            </dl>

            <AccountFlow data={query.data} accountIds={accountIds} />

            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{t.uncoveredTitle}</h3>
                <CategorizeButton
                  count={
                    new Set(
                      query.data.transactions
                        .filter((r) => r.amount < 0 && r.category === null)
                        .map((r) => r.description),
                    ).size
                  }
                />
              </div>
              {query.data.transactions.some((r) => r.kind === "expense") ? (
                <Transactions rows={query.data.transactions.filter((r) => r.kind === "expense")} />
              ) : (
                <p className="text-muted-foreground text-sm">{t.uncoveredEmpty}</p>
              )}
            </section>

            <details>
              <summary className="cursor-pointer font-semibold">
                {t.allTitle(query.data.transactions.length)}
              </summary>
              <div className="mt-2">
                <Transactions rows={query.data.transactions} showKind />
              </div>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Classifica le uscite rimaste senza categoria (es. caricate quando l'IA non era configurata). */
function CategorizeButton({ count }: { count: number }) {
  const categorize = useCategorize();
  if (count === 0) return null;
  const onClick = async () => {
    try {
      const res = await categorize.mutateAsync();
      toast.success(t.categorized(res.categorized));
    } catch (err) {
      toast.error(isApiError(err) ? err.message : apiErrorMessage("UNKNOWN"));
    }
  };
  return (
    <Button
      variant="outline"
      className="h-11"
      title={t.categorizeHint}
      disabled={categorize.isPending}
      onClick={() => void onClick()}
    >
      <Sparkles aria-hidden />
      {categorize.isPending ? t.categorizing : t.categorize(count)}
    </Button>
  );
}

function Tile({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-xl border p-3">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{formatCurrency(value)}</dd>
      {hint && <dd className="text-muted-foreground text-xs">{hint}</dd>}
    </div>
  );
}

function Transactions({ rows, showKind = false }: { rows: Row[]; showKind?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="px-2 py-2 font-medium">
              {t.columns.date}
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              {t.columns.account}
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              {t.columns.description}
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              {t.columns.category}
            </th>
            <th scope="col" className="px-2 py-2 text-right font-medium">
              {t.columns.amount}
            </th>
            {showKind && (
              <th scope="col" className="px-2 py-2 font-medium">
                {t.columns.kind}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b last:border-0">
              <td className="px-2 py-1.5 whitespace-nowrap">{formatDate(r.date)}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{r.accountName}</td>
              <td className="px-2 py-1.5">
                {r.counterparty && <span className="font-medium">{r.counterparty} · </span>}
                {r.description}
              </td>
              <td className="px-2 py-1.5 whitespace-nowrap">
                {r.category ? it.categories[r.category] : ""}
              </td>
              <td className="px-2 py-1.5 text-right whitespace-nowrap tabular-nums">
                {formatCurrency(r.amount)}
              </td>
              {showKind && (
                <td className="px-2 py-1.5 whitespace-nowrap">
                  {r.receiptId ? (
                    <Link href={routes.receipt(r.receiptId)} className="underline">
                      <Badge variant="secondary">
                        {t.kindLabels[r.kind]}
                        {r.merchantName ? ` · ${r.merchantName}` : ""}
                      </Badge>
                    </Link>
                  ) : (
                    <Badge variant={r.kind === "expense" ? "default" : "outline"}>
                      {t.kindLabels[r.kind]}
                    </Badge>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
