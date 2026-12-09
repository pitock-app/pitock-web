"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
type Patch = Schemas["AvoidabilityPatch"];

/** Applica il cambio a una pagina del dataset o a una riconciliazione già in cache. */
function patchCached(data: unknown, p: Patch): unknown {
  if (!data || typeof data !== "object") return data;
  if (p.target === "bank" && "transactions" in data) {
    const rec = data as Schemas["Reconciliation"];
    return {
      ...rec,
      transactions: rec.transactions.map((t) =>
        t.id === p.id ? { ...t, avoidability: p.avoidability } : t,
      ),
    };
  }
  if (p.target !== "bank" && "items" in data && "receipts" in data) {
    const ds = data as Schemas["StatsDataset"];
    return p.target === "item"
      ? {
          ...ds,
          items: ds.items.map((i) => (i.id === p.id ? { ...i, avoidability: p.avoidability } : i)),
        }
      : {
          ...ds,
          receipts: ds.receipts.map((r) =>
            r.id === p.id ? { ...r, avoidability: p.avoidability } : r,
          ),
        };
  }
  return data;
}

/**
 * Cambia l'evitabilità di una voce (`PUT /v1/avoidability`). La dashboard si aggiorna subito
 * (aggiornamento ottimistico); in caso di errore torna com'era.
 */
export function useSetAvoidability() {
  const queryClient = useQueryClient();
  // Dataset e riconciliazione stanno entrambi sotto "receipts".
  const queryKey = queryKeys.receipts.all();
  return useMutation({
    mutationFn: (body: Patch) => unwrap(api.PUT("/v1/avoidability", { body })),
    onMutate: async (p) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueriesData({ queryKey });
      queryClient.setQueriesData({ queryKey }, (data: unknown) => patchCached(data, p));
      return { previous };
    },
    onError: (_error, _p, context) => {
      for (const [key, data] of context?.previous ?? []) queryClient.setQueryData(key, data);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
