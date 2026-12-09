"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { categories } from "@/lib/api/enums";
import { it } from "@/lib/i18n/it";
import { useDeleteEntry, useUpdateEntry } from "./hooks/useEntryMutations";
import { avoidabilityTarget, deleteTarget, receiptTarget } from "./lib/avoidability";
import type { CategoryLine } from "./lib/dataset";
import type { Category } from "./lib/products";

const t = it.dashboard.entries;

const fieldClass =
  "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-32 shrink-0 rounded-xl border px-2 text-sm outline-none focus-visible:ring-[3px]";

type EntryProps = { line: CategoryLine; label: string };

/** Tendina per spostare una voce in un'altra categoria. */
export function CategoryPicker({ line, label }: EntryProps) {
  const mutation = useUpdateEntry();
  return (
    <select
      aria-label={t.category(label)}
      className={fieldClass}
      value={line.category}
      disabled={mutation.isPending}
      onChange={(event) => {
        const category = event.target.value as Category;
        mutation.mutate(
          { target: avoidabilityTarget(line), category },
          {
            onSuccess: () => toast.success(t.movedCategory(label, it.categories[category])),
            onError: () => toast.error(t.changeError),
          },
        );
      }}
    >
      {categories.map((category) => (
        <option key={category} value={category}>
          {it.categories[category]}
        </option>
      ))}
    </select>
  );
}

/** Nome dell'esercente dello scontrino (o del movimento): si salva uscendo dal campo o con Invio. */
export function MerchantField({ line, label }: EntryProps) {
  const mutation = useUpdateEntry();
  const [value, setValue] = useState(line.merchant ?? "");
  const save = () => {
    const name = value.trim();
    if (!name || name === line.merchant) return setValue(line.merchant ?? "");
    mutation.mutate(
      { target: receiptTarget(line), merchantName: name },
      {
        onSuccess: () => toast.success(t.renamed(name)),
        onError: () => {
          setValue(line.merchant ?? "");
          toast.error(t.changeError);
        },
      },
    );
  };
  return (
    <input
      aria-label={t.merchant(label)}
      className={fieldClass}
      value={value}
      maxLength={200}
      disabled={mutation.isPending}
      onChange={(event) => setValue(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

/** Cestino con conferma; niente per sconti e resto, che non sono spese a sé. */
export function DeleteEntryButton({ line, label }: EntryProps) {
  const [open, setOpen] = useState(false);
  const mutation = useDeleteEntry();
  const target = deleteTarget(line);
  if (!target) return null;
  const description =
    target.target === "item"
      ? t.deleteLine
      : target.target === "bank"
        ? t.deleteBank
        : t.deleteReceipt;
  const onConfirm = () =>
    mutation.mutate(target, {
      onSuccess: () => {
        setOpen(false);
        toast.success(t.deleted);
      },
      onError: () => toast.error(t.deleteError),
    });
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-label={t.delete(label)}
          />
        }
      >
        <Trash2 aria-hidden />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.deleteTitle}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">{t.cancel}</AlertDialogCancel>
          <Button
            variant="destructive"
            className="h-11"
            disabled={mutation.isPending}
            onClick={onConfirm}
          >
            {mutation.isPending ? t.deleting : t.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
