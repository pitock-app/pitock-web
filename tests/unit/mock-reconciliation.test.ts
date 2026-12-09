import { describe, expect, it } from "vitest";
import { createMockAccessToken } from "@/lib/auth/mock-session";
import type { components } from "@/lib/api/schema";
import { setupMswServer } from "../helpers/msw-server";

type Schemas = components["schemas"];

setupMswServer();

const call = (path: string, init: RequestInit & { json?: unknown } = {}) => {
  const { json, ...rest } = init;
  return fetch(`http://api.test/v1${path}`, {
    ...rest,
    ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
    headers: {
      Authorization: `Bearer ${createMockAccessToken("rec@pitock.test")}`,
      "Content-Type": "application/json",
    },
  });
};

describe("mock della riconciliazione", () => {
  it("conto, import CSV e riconciliazione", async () => {
    const created = await call("/bank-accounts", {
      method: "POST",
      json: { name: "UniCredit", kind: "bank" },
    });
    expect(created.status).toBe(201);
    const account = (await created.json()) as Schemas["BankAccount"];
    const again = await call("/bank-accounts", {
      method: "POST",
      json: { name: "UniCredit", kind: "bank" },
    });
    expect(again.status).toBe(409);

    const imported = await call(`/bank-accounts/${account.id}/import`, {
      method: "POST",
      json: {
        fileName: "movimenti.csv",
        data: btoa(
          "Data;Descrizione;Importo\n01/11/2026;BAR;-2,50\n02/11/2026;STIPENDIO;1500,00\n",
        ),
      },
    });
    expect(await imported.json()).toMatchObject({ imported: 2, skipped: 0 });

    const res = await call("/reconciliation?from=2026-11-01&to=2026-11-30");
    const body = (await res.json()) as Schemas["Reconciliation"];
    expect(body.totals).toMatchObject({ uncovered: 2.5, spending: 2.5, income: 1500 });
    expect(body.transactions.map((r) => r.kind)).toEqual(["expense", "income"]);

    expect((await call(`/bank-accounts/${account.id}`, { method: "DELETE" })).status).toBe(204);
    const list = (await (await call("/bank-accounts")).json()) as Schemas["BankAccountList"];
    expect(list.items).toEqual([]);
  });
});
