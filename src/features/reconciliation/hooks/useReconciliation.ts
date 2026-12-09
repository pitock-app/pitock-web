"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api/client";
import { queryKeys, type ReconciliationQuery } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

/** Conti con numero e date dei movimenti caricati (`GET /v1/bank-accounts`). */
export function useBankAccounts() {
  return useQuery({
    queryKey: queryKeys.bankAccounts(),
    queryFn: ({ signal }) => unwrap(api.GET("/v1/bank-accounts", { signal })),
  });
}

/** Movimenti riconciliati tra conti e scontrini (`GET /v1/reconciliation`). */
export function useReconciliation(query: ReconciliationQuery) {
  return useQuery({
    queryKey: queryKeys.receipts.reconciliation(query),
    queryFn: ({ signal }) => unwrap(api.GET("/v1/reconciliation", { params: { query }, signal })),
    placeholderData: keepPreviousData,
  });
}

/** Ogni modifica a conti o movimenti cambia elenco e riconciliazione. */
function useInvalidateBanking() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.bankAccounts() }),
      queryClient.invalidateQueries({ queryKey: ["receipts", "reconciliation"] }),
    ]);
}

export function useCreateBankAccount() {
  const invalidate = useInvalidateBanking();
  return useMutation({
    mutationFn: (body: components["schemas"]["BankAccountInput"]) =>
      unwrap(api.POST("/v1/bank-accounts", { body })),
    onSuccess: invalidate,
  });
}

export function useDeleteBankAccount() {
  const invalidate = useInvalidateBanking();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.DELETE("/v1/bank-accounts/{id}", { params: { path: { id } } })),
    onSuccess: invalidate,
  });
}

export function useImportStatement() {
  const invalidate = useInvalidateBanking();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & components["schemas"]["StatementImportInput"]) =>
      unwrap(api.POST("/v1/bank-accounts/{id}/import", { params: { path: { id } }, body })),
    onSuccess: invalidate,
  });
}

/** Classifica con l'IA le uscite senza categoria (`POST /v1/bank-accounts/categorize`). */
export function useCategorize() {
  const invalidate = useInvalidateBanking();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/bank-accounts/categorize")),
    onSuccess: invalidate,
  });
}
