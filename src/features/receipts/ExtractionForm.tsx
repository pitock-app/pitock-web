"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { toast } from "sonner";
import { totalFromItems } from "@/features/manual-entry";
import { avoidabilities, categories, paymentMethods } from "@/lib/api/enums";
import { apiErrorMessage, isApiError } from "@/lib/api/errors";
import { itemsTotalMismatch } from "@/lib/extraction";
import { formatAmountInput, formatCurrency, parseItalianNumber } from "@/lib/format";
import { it } from "@/lib/i18n/it";
import type { SavePhase } from "./hooks/useSaveFlow";
import { Disclosure, Group, Row, rowInputClass } from "./ios";
import { ItemRows } from "./ItemRows";
import {
  extractionFormSchema,
  extractionToFormValues,
  toExtractionPatch,
  type Extraction,
  type ExtractionFormOutput,
  type ExtractionFormValues,
} from "./lib/extraction-form";

const t = it.receipt.extraction;
const m = it.manualEntry;

type ExtractionFormProps = {
  extraction: Extraction;
  /** Porta il focus sul primo campo (link "Correggi"). */
  autoFocus?: boolean;
  /** Salva (e, se serve, rilancia); rigetta se il salvataggio fallisce. */
  onSave?: (patch: ReturnType<typeof toExtractionPatch>) => Promise<void>;
  phase?: SavePhase;
};

const buttonClass =
  "focus-visible:ring-ring min-h-12 rounded-[14px] bg-card text-base font-semibold focus-visible:ring-2 focus-visible:outline-none";

/** Righe e dati dello scontrino, in gruppi come le Impostazioni di iOS. */
export function ExtractionForm({
  extraction,
  autoFocus,
  onSave,
  phase = "idle",
}: ExtractionFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ExtractionFormValues, unknown, ExtractionFormOutput>({
    resolver: zodResolver(extractionFormSchema),
    defaultValues: extractionToFormValues(extraction),
  });
  const { handleSubmit, getValues, setValue, setFocus, formState, control, register } = form;
  const [items, totalText] = useWatch({ control, name: ["items", "total"] });
  const mismatch = itemsTotalMismatch(
    parseItalianNumber(totalText ?? ""),
    totalFromItems(items ?? []),
  );
  const openInvalid = useRef<((errors: FieldErrors<ExtractionFormValues>) => void) | null>(null);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(!!autoFocus);
  const busy = phase !== "idle";
  const err = formState.errors;

  useEffect(() => {
    if (autoFocus) setFocus("merchantName");
  }, [autoFocus, setFocus]);

  const computeTotal = () => {
    const total = totalFromItems(getValues("items"));
    if (total === null) {
      toast.info(m.computeTotalEmpty);
      return;
    }
    setValue("total", formatAmountInput(total), { shouldValidate: true, shouldDirty: true });
  };

  const onInvalid = (errors: FieldErrors<ExtractionFormValues>) => {
    // Le sezioni chiuse con un errore si aprono; il focus va al campo dopo il ridisegno.
    const top = Object.keys(errors).find((k) => k !== "items") as
      keyof ExtractionFormValues | undefined;
    if (errors.items) setItemsOpen(true);
    if (top) {
      setDataOpen(true);
      setTimeout(() => setFocus(top), 50);
    }
    openInvalid.current?.(errors);
  };
  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSave?.(toExtractionPatch(values));
    } catch (error) {
      setFormError(isApiError(error) ? error.message : apiErrorMessage("UNKNOWN"));
    }
    // eslint-disable-next-line react-hooks/refs -- il ref si legge solo nel gestore, non nel render
  }, onInvalid);

  const field = (name: keyof ExtractionFormValues, error?: string) => ({
    id: `extraction-${name}`,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby":
      [name === "total" && "extraction-total-hint", error && `extraction-${name}-error`]
        .filter(Boolean)
        .join(" ") || undefined,
    className: rowInputClass,
  });
  const label = phase === "saving" ? t.saving : phase === "reextracting" ? t.reextracting : t.save;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={onSubmit}
        noValidate
        aria-label={t.title}
        data-testid="extraction-form"
        className="flex flex-col gap-9"
      >
        <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-9 border-0 p-0">
          <Disclosure
            title={m.items}
            badge={String(items?.length ?? 0)}
            open={itemsOpen}
            onOpenChange={setItemsOpen}
          >
            <p className="text-muted-foreground -mt-2 px-1 text-sm">{m.itemsHint}</p>
            <ItemRows idPrefix="extraction" openRef={openInvalid} />
            <button type="button" onClick={computeTotal} className={buttonClass}>
              {m.computeTotal}
            </button>
          </Disclosure>

          <Disclosure title={t.title} open={dataOpen} onOpenChange={setDataOpen}>
            <Group>
              <Row
                id="extraction-merchantName"
                label={m.merchantName}
                error={err.merchantName?.message}
                stacked
              >
                <input
                  autoComplete="organization"
                  {...field("merchantName", err.merchantName?.message)}
                  className={rowInputClass.replace("text-right", "text-left")}
                  {...register("merchantName")}
                />
              </Row>
              <Row
                id="extraction-purchasedAt"
                label={m.purchasedAt}
                error={err.purchasedAt?.message}
              >
                <input
                  type="datetime-local"
                  {...field("purchasedAt", err.purchasedAt?.message)}
                  {...register("purchasedAt")}
                />
              </Row>
              <Row id="extraction-total" label={m.total} error={err.total?.message}>
                <input
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={m.amountPlaceholder}
                  {...field("total", err.total?.message)}
                  {...register("total")}
                />
              </Row>
              <Row id="extraction-currency" label={m.currency} error={err.currency?.message}>
                <input
                  maxLength={3}
                  autoComplete="off"
                  {...field("currency", err.currency?.message)}
                  {...register("currency")}
                />
              </Row>
            </Group>
            <p id="extraction-total-hint" className="text-muted-foreground px-4 text-[13px]">
              {m.amountHint}
            </p>
            <Group>
              <Row id="extraction-category" label={m.category} error={err.category?.message}>
                <select {...field("category", err.category?.message)} {...register("category")}>
                  <option value="">{m.choose}</option>
                  {categories.map((v) => (
                    <option key={v} value={v}>
                      {it.categories[v]}
                    </option>
                  ))}
                </select>
              </Row>
              <Row id="extraction-avoidability" label={m.avoidability} suffix={m.optional}>
                <select {...field("avoidability")} {...register("avoidability")}>
                  <option value="">{m.avoidabilityNone}</option>
                  {avoidabilities.map((v) => (
                    <option key={v} value={v}>
                      {it.avoidability[v]}
                    </option>
                  ))}
                </select>
              </Row>
              <Row
                id="extraction-paymentMethod"
                label={m.paymentMethod}
                error={err.paymentMethod?.message}
              >
                <select
                  {...field("paymentMethod", err.paymentMethod?.message)}
                  {...register("paymentMethod")}
                >
                  <option value="">{m.choose}</option>
                  {paymentMethods.map((v) => (
                    <option key={v} value={v}>
                      {it.paymentMethods[v]}
                    </option>
                  ))}
                </select>
              </Row>
            </Group>
            <Group>
              <Row
                id="extraction-merchantVat"
                label={m.merchantVat}
                suffix={m.optional}
                error={err.merchantVat?.message}
              >
                <input
                  autoComplete="off"
                  {...field("merchantVat", err.merchantVat?.message)}
                  {...register("merchantVat")}
                />
              </Row>
              <Row
                id="extraction-taxTotal"
                label={m.taxTotal}
                suffix={m.optional}
                error={err.taxTotal?.message}
              >
                <input
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={m.amountPlaceholder}
                  {...field("taxTotal", err.taxTotal?.message)}
                  {...register("taxTotal")}
                />
              </Row>
            </Group>
            <Group className="px-4 py-3.5">
              <label htmlFor="extraction-notes" className="text-base">
                {m.notes}
                <small className="text-muted-foreground ml-1 text-[13px]">({m.optional})</small>
              </label>
              <textarea
                id="extraction-notes"
                rows={5}
                aria-invalid={err.notes ? true : undefined}
                className="text-muted-foreground focus-visible:ring-ring mt-2 block w-full resize-y rounded-md bg-transparent text-base leading-6 outline-none focus-visible:ring-2"
                {...register("notes")}
              />
              {err.notes && <p className="text-destructive text-sm">{err.notes.message}</p>}
            </Group>
          </Disclosure>
        </fieldset>
        {mismatch && (
          <p
            role="status"
            className="flex items-start gap-2 rounded-[14px] border border-amber-600/40 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
            data-testid="items-total-mismatch"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t.itemsTotalMismatch(
              formatCurrency(mismatch.sum),
              formatCurrency(mismatch.total),
              formatCurrency(Math.abs(mismatch.difference)),
            )}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="bg-brand text-brand-foreground focus-visible:ring-ring min-h-[54px] rounded-2xl text-[17px] font-bold focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70"
        >
          {label}
        </button>
        {formError && (
          <p role="alert" className="text-destructive flex items-center gap-2 text-sm">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            {formError}
          </p>
        )}
      </form>
    </FormProvider>
  );
}
