import { describe, expect, it } from "vitest";
import { accountFlows } from "@/features/reconciliation/lib/flows";
import type { components } from "@/lib/api/schema";

type Row = components["schemas"]["Reconciliation"]["transactions"][number];
const row = (o: Partial<Row> & Pick<Row, "id" | "accountId" | "amount" | "kind">): Row => ({
  accountName: o.accountId.toUpperCase(),
  date: "2026-11-01",
  description: "",
  category: null,
  avoidability: null,
  counterparty: null,
  relatedId: null,
  receiptId: null,
  merchantName: null,
  ...o,
});
const labels = { income: "Entrate", spending: "Spese" };
const flows = (transactions: Row[]) => {
  const f = accountFlows({ from: "", to: "", totals: {} as never, transactions }, labels);
  return f.links.map((l) => [f.nodes[l.source]?.name, f.nodes[l.target]?.name, l.value]);
};

describe("accountFlows", () => {
  it("entrate → banca → Revolut → spese, saldo carta banca → carta", () => {
    expect(
      flows([
        row({ id: "s", accountId: "uc", amount: 1500, kind: "income" }),
        row({ id: "t1", accountId: "uc", amount: -100, kind: "transfer", relatedId: "t2" }),
        row({ id: "t2", accountId: "rv", amount: 100, kind: "transfer", relatedId: "t1" }),
        row({ id: "e1", accountId: "rv", amount: -42.5, kind: "expense" }),
        row({ id: "c1", accountId: "cc", amount: -20, kind: "covered" }),
        row({ id: "x", accountId: "uc", amount: -20, kind: "settlement", relatedId: "c1" }),
        row({ id: "d", accountId: "uc", amount: -9, kind: "duplicate" }),
      ]),
    ).toEqual([
      ["Entrate", "UC", 1500],
      ["UC", "RV", 100],
      ["RV", "Spese", 42.5],
      ["CC", "Spese", 20],
      ["UC", "CC", 20],
    ]);
  });

  it("giroconti nei due sensi: resta il netto, senza cicli", () => {
    expect(
      flows([
        row({ id: "a1", accountId: "a", amount: -100, kind: "transfer", relatedId: "b1" }),
        row({ id: "b1", accountId: "b", amount: 100, kind: "transfer", relatedId: "a1" }),
        row({ id: "b2", accountId: "b", amount: -30, kind: "transfer", relatedId: "a2" }),
        row({ id: "a2", accountId: "a", amount: 30, kind: "transfer", relatedId: "b2" }),
      ]),
    ).toEqual([["A", "B", 70]]);
  });
});
