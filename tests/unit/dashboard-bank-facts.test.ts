import { describe, expect, it } from "vitest";
import { bankFacts, receiptHref, withBankFacts } from "@/features/dashboard/lib/bank-facts";
import type { Dataset } from "@/features/dashboard/lib/dataset";
import type { components } from "@/lib/api/schema";

type Row = components["schemas"]["Reconciliation"]["transactions"][number];
const row = (o: Partial<Row>): Row => ({
  id: "t",
  accountId: "a",
  accountName: "UniCredit",
  date: "2026-11-04",
  amount: -42.5,
  description: "PAGAMENTO POS ESSELUNGA",
  category: "alimentari",
  counterparty: "Esselunga",
  avoidability: null,
  kind: "expense",
  relatedId: null,
  receiptId: null,
  merchantName: null,
  ...o,
});

describe("spese dei conti in dashboard", () => {
  it("solo le spese senza scontrino, in positivo, con esercente e categoria del modello", () => {
    const facts = bankFacts({
      from: "",
      to: "",
      totals: {} as never,
      transactions: [
        row({ id: "e" }),
        row({ id: "c", kind: "covered" }),
        row({ id: "t", kind: "transfer" }),
        row({ id: "n", category: null, counterparty: null, description: "BONIFICO" }),
      ],
    });
    expect(facts).toEqual([
      expect.objectContaining({
        id: "bank:e",
        total: 42.5,
        merchantName: "Esselunga",
        category: "alimentari",
        source: "bank",
      }),
      expect.objectContaining({ id: "bank:n", merchantName: "BONIFICO", category: "altro" }),
    ]);
    expect(receiptHref("bank:e")).toBeUndefined();
    expect(receiptHref("abc")).toBe("/receipts/abc");
  });

  it("le unisce al dataset, dal più recente", () => {
    const dataset = {
      receipts: [{ id: "r", date: "2026-11-05T10:00:00.000Z" }],
      items: [],
    } as unknown as Dataset;
    const merged = withBankFacts(
      dataset,
      bankFacts({
        from: "",
        to: "",
        totals: {} as never,
        transactions: [row({ id: "e", date: "2026-11-06" })],
      }),
    );
    expect(merged.receipts.map((r) => r.id)).toEqual(["bank:e", "r"]);
  });
});
