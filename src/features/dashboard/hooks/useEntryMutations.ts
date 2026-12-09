"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";
import type { AvoidabilityTarget } from "../lib/avoidability";

/** Dataset, riconciliazione e liste stanno tutti sotto "receipts". */
function useInvalidateReceipts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all() });
}

/** Cambia categoria o esercente di una voce (`PATCH /v1/entries/{target}/{id}`). */
export function useUpdateEntry() {
  const onSuccess = useInvalidateReceipts();
  return useMutation({
    mutationFn: ({
      target,
      ...body
    }: { target: AvoidabilityTarget } & components["schemas"]["EntryPatch"]) =>
      unwrap(api.PATCH("/v1/entries/{target}/{id}", { params: { path: target }, body })),
    onSuccess,
  });
}

/** Elimina una voce (`DELETE /v1/entries/{target}/{id}`): riga, scontrino o movimento. */
export function useDeleteEntry() {
  const onSuccess = useInvalidateReceipts();
  return useMutation({
    mutationFn: (target: AvoidabilityTarget) =>
      unwrap(api.DELETE("/v1/entries/{target}/{id}", { params: { path: target } })),
    onSuccess,
  });
}
