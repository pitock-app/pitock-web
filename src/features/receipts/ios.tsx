"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Gruppo bianco con angoli da 20px, come le Impostazioni di iOS. */
export function Group({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("bg-card overflow-hidden rounded-[20px]", className)} {...props} />;
}

/** Titolo di sezione con descrizione facoltativa. */
export function SectionTitle({
  id,
  children,
  hint,
}: {
  id: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="px-1">
      <h2 id={id} className="text-[22px] leading-7 font-bold tracking-tight">
        {children}
      </h2>
      {hint && <p className="text-muted-foreground mt-0.5 text-sm">{hint}</p>}
    </div>
  );
}

export const rowInputClass =
  "min-h-11 w-full min-w-0 flex-1 rounded-md bg-transparent text-right text-base text-muted-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:text-destructive";

/** Riga etichetta a sinistra, valore a destra, separatore sottile. */
export function Row({
  id,
  label,
  suffix,
  error,
  stacked,
  children,
}: {
  id: string;
  label: string;
  suffix?: string;
  error?: string;
  /** Etichetta sopra il valore (campi lunghi). */
  stacked?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="border-border ml-4 border-t py-0.5 pr-4 first:border-t-0">
      <div
        className={cn(
          "flex min-h-[52px] gap-3",
          stacked ? "flex-col justify-center py-2" : "items-center",
        )}
      >
        <label htmlFor={id} className="flex-none text-base">
          {label}
          {suffix && <small className="text-muted-foreground ml-1 text-[13px]">({suffix})</small>}
        </label>
        {children}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-destructive pb-2 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Sezione ripiegabile: il titolo è un pulsante (`aria-expanded`), il contenuto resta montato
 * (`hidden`) così i campi del form non perdono i valori né la validazione.
 */
export function Disclosure({
  title,
  badge,
  open: controlled,
  onOpenChange,
  defaultOpen = false,
  children,
}: {
  title: string;
  /** Testo a destra del titolo, es. il numero di righe. */
  badge?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [inner, setInner] = useState(defaultOpen);
  const open = controlled ?? inner;
  const panel = useId();
  const toggle = () => {
    setInner(!open);
    onOpenChange?.(!open);
  };
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={toggle}
          className="focus-visible:ring-ring flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-1 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          <span className="text-[22px] leading-7 font-bold tracking-tight">{title}</span>
          <span className="text-muted-foreground flex items-center gap-1.5 text-[15px]">
            {badge}
            <ChevronDown
              aria-hidden
              className={cn(
                "size-5 transition-transform motion-reduce:transition-none",
                open && "rotate-180",
              )}
            />
          </span>
        </button>
      </h2>
      <div
        id={panel}
        hidden={!open}
        className="animate-in fade-in-0 slide-in-from-top-1 flex flex-col gap-3.5 duration-200 motion-reduce:animate-none"
      >
        {children}
      </div>
    </section>
  );
}
