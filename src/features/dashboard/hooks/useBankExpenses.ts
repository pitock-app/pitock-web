"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { bankFacts } from "../lib/bank-facts";

/** Inizio del periodo "da sempre" per la riconciliazione, che vuole una data. */
const ALL_TIME_FROM = "2000-01-01";

/**
 * Spese dei conti senza scontrino nel periodo (`GET /v1/reconciliation`), stessa cache della
 * pagina Riconciliazione. Il periodo della dashboard è già in giorni (YYYY-MM-DD).
 */
export function useBankExpenses(range: { from?: string; to?: string } | null) {
  const query = range
    ? {
        from: range.from?.slice(0, 10) ?? ALL_TIME_FROM,
        ...(range.to ? { to: range.to.slice(0, 10) } : {}),
      }
    : {};
  return useQuery({
    queryKey: queryKeys.receipts.reconciliation(query),
    queryFn: ({ signal }) => unwrap(api.GET("/v1/reconciliation", { params: { query }, signal })),
    select: bankFacts,
    enabled: range !== null,
    placeholderData: keepPreviousData,
    // Senza conti o con un errore la dashboard resta quella degli scontrini.
    retry: false,
  });
}
