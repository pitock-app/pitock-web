"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { apiErrorMessage, isApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { it } from "@/lib/i18n/it";
import { isPendingStatus } from "../lib/status";
import { useReextract, useUpdateExtraction } from "./useReceipt";

type ReceiptDetail = components["schemas"]["ReceiptDetail"];
type Patch = components["schemas"]["ExtractionPatch"];

export type SavePhase = "idle" | "saving" | "reextracting";

const t = it.receipt.extraction;

/**
 * "Salva modifiche": salva le correzioni e, se lo scontrino è giallo, rilancia l'estrazione
 * con le correzioni come dati confermati. Vive sopra il form, che si rimonta con la nuova estrazione.
 */
export function useSaveFlow(receiptId: string, detail: ReceiptDetail) {
  const update = useUpdateExtraction();
  const reextract = useReextract();
  const [phase, setPhase] = useState<SavePhase>("idle");
  const [waiting, setWaiting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  // Blocca doppi invii prima che React ridisegni il pulsante.
  const busy = useRef(false);
  const { status, errorCode } = detail.receipt;
  const extraction = detail.extraction;

  // Il rilancio è asincrono sul server: si finisce quando l'elaborazione non è più in corso.
  useEffect(() => {
    if (!waiting || isPendingStatus(status)) return;
    /* eslint-disable react-hooks/set-state-in-effect -- fine di un'elaborazione sul server */
    setWaiting(false);
    setPhase("idle");
    /* eslint-enable react-hooks/set-state-in-effect */
    busy.current = false;
    if (!errorCode && status === "extracted") toast.success(t.confirmed);
  }, [waiting, status, errorCode]);

  const relaunch = async () => {
    setPhase("reextracting");
    try {
      await reextract.mutateAsync({ id: receiptId, body: { confirmCurrent: true } });
      setWaiting(true);
    } catch (error) {
      setRequestError(isApiError(error) ? error.message : apiErrorMessage("UNKNOWN"));
      setPhase("idle");
      busy.current = false;
    }
  };

  /** Rigetta (throw) solo se il salvataggio fallisce: il form mostra l'errore. */
  const save = async (patch: Patch) => {
    if (busy.current || !extraction) return;
    busy.current = true;
    setRequestError(null);
    const needsRelaunch = extraction.review === "attention" && detail.receipt.source !== "manual";
    setPhase("saving");
    try {
      await update.mutateAsync({ extractionId: extraction.id, body: patch });
    } catch (error) {
      setPhase("idle");
      busy.current = false;
      throw error;
    }
    if (needsRelaunch) return relaunch();
    toast.success(t.saved);
    setPhase("idle");
    busy.current = false;
  };

  /** "Riprova": le correzioni sono già salvate, si rilancia soltanto. */
  const retry = async () => {
    if (busy.current) return;
    busy.current = true;
    setRequestError(null);
    await relaunch();
  };

  // Rilancio finito male: lo scontrino resta `extracted` con il motivo in `errorCode`.
  const failure =
    phase === "idle" && !isPendingStatus(status)
      ? (requestError ?? (status === "extracted" && errorCode ? apiErrorMessage(errorCode) : null))
      : null;

  return { phase, save, retry, failure };
}
