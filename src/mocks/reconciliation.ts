import type { components } from "@/lib/api/schema";
import { parseItalianNumber } from "@/lib/format";
import { parseCsv } from "./parse-csv";

type Schemas = components["schemas"];
type MockTransaction = {
  id: string;
  date: string;
  amount: number;
  description: string;
  avoidability?: Schemas["Avoidability"] | null;
  category?: Schemas["Category"];
  counterparty?: string;
};
type MockAccount = Omit<Schemas["BankAccount"], "transactionCount" | "firstDate" | "lastDate"> & {
  transactions: MockTransaction[];
};

const accounts = new Map<string, MockAccount[]>();

export function resetMockReconciliation() {
  accounts.clear();
}

export function forgetMockReconciliation(owner: string) {
  accounts.delete(owner);
}

const ownerAccounts = (owner: string) => accounts.get(owner) ?? [];

function toAccount({ transactions, ...a }: MockAccount): Schemas["BankAccount"] {
  const dates = transactions.map((t) => t.date).sort();
  return {
    ...a,
    transactionCount: transactions.length,
    firstDate: dates[0] ?? null,
    lastDate: dates.at(-1) ?? null,
  };
}

export const listMockAccounts = (owner: string): Schemas["BankAccountList"] => ({
  items: ownerAccounts(owner).map(toAccount),
});

/** Evitabilità di un movimento; false se non esiste. */
export function setMockBankAvoidability(
  owner: string,
  id: string,
  value: Schemas["Avoidability"] | null,
): boolean {
  const tx = ownerAccounts(owner)
    .flatMap((a) => a.transactions)
    .find((t) => t.id === id);
  if (tx) tx.avoidability = value;
  return tx !== undefined;
}

/** Categoria o esercente di un movimento corretti dall'utente; false se non esiste. */
export function patchMockTransaction(owner: string, id: string, patch: Schemas["EntryPatch"]) {
  const tx = ownerAccounts(owner)
    .flatMap((a) => a.transactions)
    .find((t) => t.id === id);
  if (!tx) return false;
  if (patch.category) tx.category = patch.category;
  if (patch.merchantName) tx.counterparty = patch.merchantName;
  return true;
}

export function deleteMockTransaction(owner: string, id: string): boolean {
  for (const account of ownerAccounts(owner)) {
    const index = account.transactions.findIndex((t) => t.id === id);
    if (index >= 0) {
      account.transactions.splice(index, 1);
      return true;
    }
  }
  return false;
}

/** null se il nome esiste già (il backend risponde 409). */
export function createMockAccount(owner: string, input: Schemas["BankAccountInput"]) {
  const name = input.name.trim();
  if (ownerAccounts(owner).some((a) => a.name === name)) return null;
  const account: MockAccount = {
    id: crypto.randomUUID(),
    name,
    kind: input.kind,
    createdAt: new Date().toISOString(),
    transactions: [],
  };
  accounts.set(owner, [...ownerAccounts(owner), account]);
  return toAccount(account);
}

export function deleteMockAccount(owner: string, id: string): boolean {
  const list = ownerAccounts(owner);
  accounts.set(
    owner,
    list.filter((a) => a.id !== id),
  );
  return list.some((a) => a.id === id);
}

const isoDate = (v: string) => {
  const eu = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(v.trim());
  if (eu) return `${eu[3]}-${eu[2]!.padStart(2, "0")}-${eu[1]!.padStart(2, "0")}`;
  return /^\d{4}-\d{2}-\d{2}/.test(v.trim()) ? v.trim().slice(0, 10) : null;
};

/**
 * Import semplificato: solo CSV, colonne riconosciute dal nome, nessun controllo dei doppioni.
 * shortcut: il riconoscimento completo delle colonne sta nel backend; qui basta per provare la UI.
 * Restituisce null se il CSV non si legge (il backend risponde 400), undefined se il conto non c'è.
 */
export function importMockStatement(
  owner: string,
  id: string,
  fileName: string,
  data: string,
): Schemas["StatementImportResult"] | null | undefined {
  const account = ownerAccounts(owner).find((a) => a.id === id);
  if (!account) return undefined;
  // shortcut: nel mock solo CSV; Excel, PDF e Markdown li legge il backend vero.
  if (!/\.csv$/i.test(fileName)) return null;
  const csv = new TextDecoder().decode(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)));
  let parsed;
  try {
    parsed = parseCsv(csv);
  } catch {
    return null;
  }
  const col = (re: RegExp) => parsed.headers.findIndex((h) => re.test(h));
  const dateCol = col(/data|date/i);
  const amountCol = col(/importo|amount|lordo/i);
  const descCol = col(/descri|nome|name|causale/i);
  if (dateCol < 0 || amountCol < 0) return null;
  let skipped = 0;
  for (const row of parsed.rows) {
    const date = isoDate(row[dateCol] ?? "");
    const amount = parseItalianNumber(row[amountCol] ?? "");
    if (!date || amount === null || amount === 0) {
      skipped++;
      continue;
    }
    const description = descCol >= 0 ? (row[descCol] ?? "") : "";
    account.transactions.push({ id: crypto.randomUUID(), date, amount, description });
  }
  return {
    imported: parsed.rows.length - skipped,
    duplicates: 0,
    skipped,
    inverted: false,
    columns: {
      date: parsed.headers[dateCol] ?? "",
      amount: parsed.headers[amountCol] ?? "",
      description: descCol >= 0 ? [parsed.headers[descCol] ?? ""] : [],
    },
  };
}

/** Riconciliazione finta: uscite = spese senza scontrino, entrate = entrate. */
export function mockReconciliation(
  owner: string,
  from: string,
  to: string,
): Schemas["Reconciliation"] {
  const transactions = ownerAccounts(owner)
    .flatMap((a) =>
      a.transactions
        .filter((t) => t.date >= from && t.date <= to)
        .map((t) => ({
          ...t,
          accountId: a.id,
          accountName: a.name,
          kind: (t.amount < 0 ? "expense" : "income") as Schemas["ReconciliationKind"],
          relatedId: null,
          receiptId: null,
          merchantName: null,
          category: t.category ?? null,
          counterparty: t.counterparty ?? null,
          avoidability: t.avoidability ?? null,
        })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const sum = (kind: string) =>
    Math.round(
      transactions.filter((t) => t.kind === kind).reduce((s, t) => s + Math.abs(t.amount), 0) * 100,
    ) / 100;
  const uncovered = sum("expense");
  return {
    from,
    to,
    totals: {
      receipts: 0,
      uncovered,
      spending: uncovered,
      covered: 0,
      transfers: 0,
      duplicates: 0,
      settlements: 0,
      income: sum("income"),
    },
    transactions,
  };
}
