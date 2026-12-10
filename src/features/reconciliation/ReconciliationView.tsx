"use client";

import Link from "next/link";
import { Landmark, Plus, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { Field, NativeSelect } from "@/components/form";
import { EmptyState, ErrorState } from "@/components/layout";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bankAccountKinds } from "@/lib/api/enums";
import { apiErrorMessage, isApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { formatDate } from "@/lib/format";
import { it } from "@/lib/i18n/it";
import {
  useBankAccounts,
  useCreateBankAccount,
  useDeleteBankAccount,
  useImportStatement,
} from "./hooks/useReconciliation";
import { ReconciliationSummary } from "./ReconciliationSummary";

const t = it.reconciliation;
type BankAccount = components["schemas"]["BankAccount"];
type Kind = components["schemas"]["BankAccountKind"];

const errorText = (err: unknown) => (isApiError(err) ? err.message : apiErrorMessage("UNKNOWN"));

/** Il corpo JSON passa da Vercel (max 4,5 MB): 3 MB di file diventano 4 MB in base64. */
const MAX_FILE_BYTES = 3 * 1024 * 1024;
const ACCEPT =
  ".csv,.md,.markdown,.txt,.xlsx,.xls,.ods,.pdf,text/csv,text/markdown,text/plain,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function toBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  // A blocchi: String.fromCharCode con troppi argomenti supera lo stack.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Tipo suggerito dal nome: "Carta …" è una carta di credito, le app sono wallet. */
function guessKind(name: string): Kind {
  const n = name.toLowerCase();
  if (/carta|card|amex|nexi/.test(n)) return "credit_card";
  if (/revolut|paypal|satispay|hype|n26|wise|prepagat/.test(n)) return "wallet";
  return "bank";
}

export function ReconciliationView() {
  const accounts = useBankAccounts();

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t.accountsTitle}</CardTitle>
          <p className="text-muted-foreground text-sm">{t.accountsDescription}</p>
          <p className="text-muted-foreground text-sm">{t.formatsHint}</p>
          <p className="text-muted-foreground text-sm">
            {it.aiNotice.reconciliation}{" "}
            <Link href="/legal#uso" className="underline underline-offset-4">
              {it.aiNotice.link}
            </Link>
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {accounts.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : accounts.isError ? (
            <ErrorState onRetry={() => void accounts.refetch()} />
          ) : accounts.data.items.length === 0 ? (
            <EmptyState icon={Landmark} title={t.emptyTitle} description={t.emptyDescription} />
          ) : (
            <ul className="flex flex-col divide-y">
              {accounts.data.items.map((account) => (
                <AccountRow key={account.id} account={account} />
              ))}
            </ul>
          )}
          <NewAccountForm />
        </CardContent>
      </Card>

      {accounts.data && accounts.data.items.length > 0 && (
        <ReconciliationSummary accountIds={accounts.data.items.map((a) => a.id)} />
      )}
    </div>
  );
}

function NewAccountForm() {
  const id = useId();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>("bank");
  const [kindTouched, setKindTouched] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const create = useCreateBankAccount();

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(undefined);
    try {
      const account = await create.mutateAsync({ name: name.trim(), kind });
      toast.success(t.added(account.name));
      setName("");
      setKindTouched(false);
      setKind("bank");
    } catch (err) {
      setError(isApiError(err) && err.code === "DUPLICATE" ? t.duplicateName : errorText(err));
    }
  };

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-2">
      {/* Suggerimento ed errore sotto la riga: dentro i campi ne sfalserebbero l'allineamento. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field id={`${id}-name`} label={t.nameLabel} className="flex-1">
          {(control) => (
            <>
              <Input
                {...control}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
                list={`${id}-suggestions`}
                required
                maxLength={60}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!kindTouched) setKind(guessKind(e.target.value));
                }}
                className="h-11"
              />
              <datalist id={`${id}-suggestions`}>
                {t.nameSuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field id={`${id}-kind`} label={t.kindLabel} className="sm:w-72">
          {(control) => (
            <NativeSelect
              {...control}
              value={kind}
              onChange={(e) => {
                setKind(e.target.value as Kind);
                setKindTouched(true);
              }}
            >
              {bankAccountKinds.map((k) => (
                <option key={k} value={k}>
                  {t.kinds[k]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Button
          type="submit"
          size="lg"
          className="h-11"
          disabled={create.isPending || !name.trim()}
        >
          <Plus aria-hidden />
          {create.isPending ? t.adding : t.addAccount}
        </Button>
      </div>
      <p id={`${id}-hint`} className="text-muted-foreground text-xs">
        {t.nameHint}
      </p>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </form>
  );
}

function AccountRow({ account }: { account: BankAccount }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useImportStatement();

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    for (const file of Array.from(event.target.files ?? [])) {
      try {
        if (file.size > MAX_FILE_BYTES) {
          toast.error(t.tooLarge(file.name));
          continue;
        }
        const res = await upload.mutateAsync({
          id: account.id,
          fileName: file.name,
          data: await toBase64(file),
        });
        toast.success(t.imported(account.name, res.imported, res.duplicates), {
          description: res.inverted ? t.inverted : undefined,
        });
      } catch (err) {
        toast.error(`${file.name}: ${errorText(err)}`);
      }
    }
    event.target.value = ""; // permette di ricaricare lo stesso file
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{account.name}</p>
        <p className="text-muted-foreground text-sm">
          {t.kinds[account.kind]} · {t.rows(account.transactionCount)}
          {account.firstDate && account.lastDate
            ? ` · ${t.range(formatDate(account.firstDate), formatDate(account.lastDate))}`
            : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {/* Nascosto: lo apre il pulsante, che è quello raggiungibile da tastiera. */}
        <input
          ref={inputRef}
          type="file"
          tabIndex={-1}
          aria-hidden
          accept={ACCEPT}
          multiple
          className="sr-only"
          onChange={(e) => void onFiles(e)}
        />
        <Button
          variant="outline"
          className="h-11"
          disabled={upload.isPending}
          aria-label={`${t.upload} ${account.name}`}
          onClick={() => inputRef.current?.click()}
        >
          <Upload aria-hidden />
          {upload.isPending ? t.uploading : t.upload}
        </Button>
        <DeleteAccountDialog account={account} />
      </div>
    </li>
  );
}

function DeleteAccountDialog({ account }: { account: BankAccount }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = useDeleteBankAccount();

  const onConfirm = async () => {
    setError(null);
    try {
      await remove.mutateAsync(account.id);
      setOpen(false);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={`${t.remove} ${account.name}`}
          />
        }
      >
        <Trash2 aria-hidden />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.removeTitle(account.name)}</AlertDialogTitle>
          <AlertDialogDescription>{t.removeDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">{t.removeCancel}</AlertDialogCancel>
          <Button
            variant="destructive"
            className="h-11"
            disabled={remove.isPending}
            onClick={() => void onConfirm()}
          >
            {remove.isPending ? t.removing : t.remove}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
