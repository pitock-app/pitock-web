import type { components } from "@/lib/api/schema";

type Reconciliation = components["schemas"]["Reconciliation"];

export type FlowNode = { key: string; name: string; kind: "income" | "account" | "spending" };
export type AccountFlows = {
  nodes: FlowNode[];
  links: { source: number; target: number; value: number }[];
};

const INCOME = "income";
const SPENDING = "spending";

/**
 * Come si spostano i soldi: entrate → conti → altri conti (giroconti, saldo carta) → spese.
 * Tra due conti resta solo il saldo netto, e un collegamento che chiuderebbe un giro viene
 * scartato: il Sankey non disegna i cicli.
 */
export function accountFlows(
  r: Reconciliation,
  labels: { income: string; spending: string },
): AccountFlows {
  const byId = new Map(r.transactions.map((t) => [t.id, t]));
  const cents = new Map<string, number>();
  const add = (from: string, to: string, amount: number) => {
    if (from === to) return;
    const key = `${from}\u0000${to}`;
    cents.set(key, (cents.get(key) ?? 0) + Math.round(Math.abs(amount) * 100));
  };
  const names = new Map<string, string>();
  for (const t of r.transactions) {
    names.set(t.accountId, t.accountName);
    const related = t.relatedId ? byId.get(t.relatedId) : undefined;
    if (t.kind === "income") add(INCOME, t.accountId, t.amount);
    else if (t.kind === "expense" || t.kind === "covered") add(t.accountId, SPENDING, t.amount);
    else if ((t.kind === "transfer" && t.amount < 0) || t.kind === "settlement") {
      // L'altra metà fuori dal periodo: il conto di arrivo non si conosce.
      if (related) add(t.accountId, related.accountId, t.amount);
    }
  }

  // Netto tra coppie di conti: A→B 100 e B→A 30 diventano A→B 70.
  const edges: { from: string; to: string; value: number }[] = [];
  for (const [key, value] of cents) {
    const [from = "", to = ""] = key.split("\u0000");
    const back = cents.get(`${to}\u0000${from}`) ?? 0;
    if (value > back) edges.push({ from, to, value: value - back });
  }
  edges.sort((a, b) => b.value - a.value);

  // I più grandi per primi; uno che chiude un giro si scarta.
  const out = new Map<string, string[]>();
  const reaches = (from: string, to: string, seen = new Set<string>()): boolean =>
    from === to ||
    (out.get(from) ?? []).some(
      (next) => !seen.has(next) && (seen.add(next), reaches(next, to, seen)),
    );
  const kept = edges.filter((e) => {
    if (reaches(e.to, e.from)) return false;
    out.set(e.from, [...(out.get(e.from) ?? []), e.to]);
    return true;
  });

  const keys = [...new Set(kept.flatMap((e) => [e.from, e.to]))];
  const nodes: FlowNode[] = keys.map((key) =>
    key === INCOME
      ? { key, name: labels.income, kind: "income" }
      : key === SPENDING
        ? { key, name: labels.spending, kind: "spending" }
        : { key, name: names.get(key) ?? key, kind: "account" },
  );
  const index = new Map(keys.map((k, i) => [k, i]));
  return {
    nodes,
    links: kept.map((e) => ({
      source: index.get(e.from) ?? 0,
      target: index.get(e.to) ?? 0,
      value: e.value / 100,
    })),
  };
}
