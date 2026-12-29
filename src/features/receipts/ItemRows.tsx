"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFormContext, useFieldArray, useWatch, type FieldErrors } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { emptyItem } from "@/features/manual-entry";
import { avoidabilities, categories } from "@/lib/api/enums";
import { it } from "@/lib/i18n/it";
import { cn } from "@/lib/utils";
import { Group, Row, rowInputClass } from "./ios";
import type { ExtractionFormValues } from "./lib/extraction-form";

const t = it.manualEntry;
const s = it.receipt.extraction.itemsSummary;

const DOT: Record<string, string> = {
  essenziale: "bg-[#2f9e5b]",
  utile: "bg-[#3b7ddd]",
  superfluo: "bg-[#e8930c]",
  "": "bg-[#a5a5ad]",
};

type Item = ExtractionFormValues["items"][number];

function mathLine(item: Item): string {
  const price = item.unitPrice?.trim();
  const base = !price
    ? s.unitPriceMissing
    : item.quantity?.trim()
      ? `${item.quantity.trim()} × ${price} €`
      : s.unitPriceOnly(`${price} €`);
  return item.vatRate?.trim() ? `${base} · ${s.vat(item.vatRate.trim())}` : base;
}

/** Chiave del primo campo con errore in una riga. */
function firstItemError(errors: FieldErrors<ExtractionFormValues>): number {
  const items = errors.items;
  if (!Array.isArray(items)) return -1;
  return items.findIndex((e) => e && Object.keys(e).length > 0);
}

/** Righe dello scontrino: chiuse in sintesi, una sola aperta alla volta per la modifica. */
export function ItemRows({
  idPrefix,
  openRef,
}: {
  idPrefix: string;
  /** Il form lo chiama quando la validazione fallisce su una riga chiusa. */
  openRef: React.RefObject<((errors: FieldErrors<ExtractionFormValues>) => void) | null>;
}) {
  const { control, register, setFocus, formState } = useFormContext<ExtractionFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = useWatch({ control, name: "items" }) ?? [];
  const [open, setOpen] = useState<string | null>(null);
  const focusOnOpen = useRef<string | null>(null);

  // Il focus va al campo solo dopo che la riga è stata disegnata.
  useEffect(() => {
    const name = focusOnOpen.current;
    if (name && open) {
      focusOnOpen.current = null;
      setFocus(name as `items.${number}.description`);
    }
  }, [open, setFocus]);

  useEffect(() => {
    openRef.current = (errors) => {
      const index = firstItemError(errors);
      const field = fields[index];
      if (!field) return;
      const itemErrors = (errors.items as Record<number, Record<string, unknown>>)[index];
      setOpen(field.id);
      focusOnOpen.current = `items.${index}.${Object.keys(itemErrors)[0]}`;
    };
  });

  const add = () => {
    append({ ...emptyItem }, { shouldFocus: false });
    focusOnOpen.current = `items.${fields.length}.description`;
  };
  // Una riga appena aggiunta si apre subito.
  const lastId = fields.at(-1)?.id;
  const knownIds = useRef(new Set(fields.map((f) => f.id)));
  useEffect(() => {
    if (lastId && !knownIds.current.has(lastId)) setOpen(lastId);
    knownIds.current = new Set(fields.map((f) => f.id));
  }, [fields, lastId]);

  return (
    <Group>
      {fields.map((field, index) => {
        const item = items[index] ?? field;
        const isOpen = open === field.id;
        const id = (name: string) => `${idPrefix}-items-${index}-${name}`;
        const panelId = id("panel");
        const err = formState.errors.items?.[index];
        const dot = DOT[item.avoidability ?? ""] ?? DOT[""];
        const category = item.category
          ? it.categories[item.category as keyof typeof it.categories]
          : t.itemCategoryFromReceipt;
        const avoidability = item.avoidability
          ? it.avoidability[item.avoidability as keyof typeof it.avoidability]
          : t.avoidabilityNone;
        const inputProps = (name: keyof Item, error?: string) => ({
          id: id(name),
          "aria-invalid": error ? (true as const) : undefined,
          "aria-describedby": error ? `${id(name)}-error` : undefined,
          className: rowInputClass,
          ...register(`items.${index}.${name}` as `items.${number}.description`),
        });
        return (
          <div
            key={field.id}
            role="group"
            aria-label={t.itemLabel(index + 1)}
            className="border-border border-b"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : field.id)}
              className="focus-visible:ring-ring flex min-h-11 w-full items-start gap-3 px-4 py-[18px] text-left focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                <span className="text-[17px] leading-[22px] font-semibold break-words">
                  {item.description?.trim() || s.newRow}
                </span>
                <span className="text-muted-foreground text-[15px] leading-5 tabular-nums">
                  {mathLine(item)}
                </span>
                <span className="text-muted-foreground flex flex-wrap items-center gap-x-[7px] text-sm leading-5">
                  <span>{category}</span>
                  <span aria-hidden className={cn("ml-[5px] size-2 rounded-full", dot)} />
                  <span>{avoidability}</span>
                </span>
              </span>
              <span className="text-[17px] leading-[22px] font-semibold whitespace-nowrap tabular-nums">
                {item.amount?.trim() ? `${item.amount.trim()} €` : s.noAmount}
              </span>
              {isOpen ? (
                <ChevronUp aria-hidden className="text-muted-foreground mt-0.5 size-5 shrink-0" />
              ) : (
                <ChevronDown aria-hidden className="text-muted-foreground mt-0.5 size-5 shrink-0" />
              )}
            </button>
            {isOpen && (
              <div
                id={panelId}
                className="bg-background animate-in fade-in-0 slide-in-from-top-1 mx-3 mb-3.5 rounded-[14px] duration-200 motion-reduce:animate-none"
              >
                <Row id={id("description")} label={t.description} error={err?.description?.message}>
                  <input {...inputProps("description", err?.description?.message)} />
                </Row>
                <Row id={id("category")} label={t.itemCategory}>
                  <select {...inputProps("category")} className={cn(rowInputClass, "text-right")}>
                    <option value="">{t.itemCategoryFromReceipt}</option>
                    {categories.map((value) => (
                      <option key={value} value={value}>
                        {it.categories[value]}
                      </option>
                    ))}
                  </select>
                </Row>
                <Row id={id("avoidability")} label={t.avoidability}>
                  <select {...inputProps("avoidability")}>
                    <option value="">{t.avoidabilityNone}</option>
                    {avoidabilities.map((value) => (
                      <option key={value} value={value}>
                        {it.avoidability[value]}
                      </option>
                    ))}
                  </select>
                </Row>
                <Row id={id("quantity")} label={t.quantity} error={err?.quantity?.message}>
                  <input
                    inputMode="decimal"
                    placeholder="Non indicata"
                    {...inputProps("quantity", err?.quantity?.message)}
                  />
                </Row>
                <Row id={id("unitPrice")} label={t.unitPrice} error={err?.unitPrice?.message}>
                  <input
                    inputMode="decimal"
                    {...inputProps("unitPrice", err?.unitPrice?.message)}
                  />
                </Row>
                <Row id={id("amount")} label={t.amount} error={err?.amount?.message}>
                  <input inputMode="decimal" {...inputProps("amount", err?.amount?.message)} />
                </Row>
                <Row id={id("vatRate")} label={t.vatRate} error={err?.vatRate?.message}>
                  <input inputMode="decimal" {...inputProps("vatRate", err?.vatRate?.message)} />
                </Row>
                <div className="border-border ml-4 flex items-center justify-between border-t pr-4">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-tint h-11 px-0 text-base"
                    onClick={() => setOpen(null)}
                  >
                    Chiudi
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive h-11 px-0 text-base"
                    aria-label={t.removeItem(index + 1)}
                    onClick={() => {
                      setOpen(null);
                      remove(index);
                    }}
                  >
                    Rimuovi la riga
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={add}
        className="text-tint focus-visible:ring-ring min-h-[54px] w-full px-4 text-left text-[17px] focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        {t.addItem}
      </button>
    </Group>
  );
}
