"use client";

import { toast } from "sonner";
import { avoidabilities } from "@/lib/api/enums";
import { it } from "@/lib/i18n/it";
import { useSetAvoidability } from "./hooks/useSetAvoidability";
import { avoidabilityTarget } from "./lib/avoidability";
import type { CategoryLine } from "./lib/dataset";
import type { Avoidability } from "./lib/products";

const t = it.dashboard.avoidability;

const selectClass =
  "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-32 shrink-0 rounded-xl border px-2 text-sm outline-none focus-visible:ring-[3px]";

/**
 * Tendina per cambiare l'evitabilità di una voce. La dashboard si aggiorna subito e la voce
 * passa al nuovo livello; un toast conferma e permette di annullare.
 */
export function AvoidabilityPicker({ line, label }: { line: CategoryLine; label: string }) {
  const mutation = useSetAvoidability();
  const target = avoidabilityTarget(line);
  const save = (value: Avoidability | null, previous: Avoidability | null) =>
    mutation.mutate(
      { ...target, avoidability: value },
      {
        onSuccess: () =>
          toast.success(t.moved(label, value ? it.avoidability[value] : t.unclassified), {
            action: {
              label: t.undo,
              onClick: () => mutation.mutate({ ...target, avoidability: previous }),
            },
          }),
        onError: () => toast.error(t.changeError),
      },
    );
  return (
    <select
      aria-label={t.change(label)}
      className={selectClass}
      value={line.avoidability ?? ""}
      onChange={(event) =>
        save((event.target.value || null) as Avoidability | null, line.avoidability)
      }
    >
      {line.avoidability === null && <option value="">{t.choose}</option>}
      {avoidabilities.map((level) => (
        <option key={level} value={level}>
          {it.avoidability[level]}
        </option>
      ))}
    </select>
  );
}
