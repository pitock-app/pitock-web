import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardView } from "@/features/dashboard";
import {
  filtersFromRange,
  quickRange,
  serializeDashboardFilters,
} from "@/features/dashboard/lib/dashboard-period";
import type { components } from "@/lib/api/schema";
import { createMockAuthProvider } from "@/lib/auth/mock-auth";
import { formatCurrency, toRomeDateInput } from "@/lib/format";
import { server, setupMswServer } from "../helpers/msw-server";
import { renderWithQuery } from "../helpers/render";

/** Apre il pannello dei filtri dal pulsante in barra. */
const openFilters = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: /^Filtri/ }));
const apply = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Applica" }));

type Stats = components["schemas"]["Stats"];
type Dataset = components["schemas"]["StatsDataset"];

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
  search: new URLSearchParams(),
}));
const provider = vi.hoisted(() => ({ current: null as unknown }));

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => "/dashboard",
  useSearchParams: () => nav.search,
}));
vi.mock("@/lib/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth")>()),
  getAuthProvider: () => provider.current,
}));

setupMswServer();

/**
 * Il router finto non cambia l'URL: si applica a mano l'ultima navigazione (push o replace)
 * e si rende di nuovo, come farebbe Next dopo `router.push`.
 */
function followNavigation(rerender: () => void) {
  const calls = [nav.router.push, nav.router.replace].flatMap((fn) =>
    fn.mock.calls.map((call, i) => ({
      url: call[0] as string,
      order: fn.mock.invocationCallOrder[i]!,
    })),
  );
  const last = calls.sort((a, b) => b.order - a.order)[0];
  if (!last) throw new Error("Nessuna navigazione da applicare");
  nav.search = new URLSearchParams(last.url.split("?")[1] ?? "");
  act(rerender);
}

/** Importo come lo legge Testing Library, che normalizza gli spazi. */
const money = (value: number) => formatCurrency(value).replace(/\s/g, " ");

beforeEach(async () => {
  vi.clearAllMocks();
  window.localStorage.clear();
  // Intervallo fisso: settembre 2026.
  nav.search = new URLSearchParams("period=custom&from=2026-09-01&to=2026-09-30");
  const auth = createMockAuthProvider();
  provider.current = auth;
  await auth.signIn("anna@pitock.test", "x");
});

const receipt = (
  id: string,
  date: string,
  merchantName: string,
  total: number,
  category: Dataset["receipts"][number]["category"],
  source: Dataset["receipts"][number]["source"] = "camera",
) => ({
  id,
  date,
  merchantName,
  merchantOriginal: merchantName,
  total,
  category,
  avoidability: null,
  source,
});

const line = (
  receiptId: string,
  description: string,
  unitPrice: number,
  quantity = 1,
  category: Dataset["items"][number]["category"] = "alimentari",
) => ({
  id: `${receiptId}-${description}`,
  receiptId,
  description,
  quantity,
  unitPrice,
  amount: unitPrice * quantity,
  category,
  normalizedName: null,
  brand: null,
  size: null,
  sizeUnit: null,
  avoidability: null,
});

/** Settembre 2026: latte in due negozi a prezzi diversi, benzina senza righe. */
const dataset: Dataset = {
  from: "2026-08-31T22:00:00.000Z",
  to: "2026-09-30T22:00:00.000Z",
  truncated: false,
  nextCursor: null,
  receipts: [
    receipt("r4", "2026-09-20T09:00:00Z", "Esselunga", 30, "casa", "file"),
    receipt("r3", "2026-09-12T09:00:00Z", "Eni", 60, "carburante", "manual"),
    receipt("r2", "2026-09-10T09:00:00Z", "Lidl", 15, "alimentari"),
    receipt("r1", "2026-09-03T09:00:00Z", "Esselunga", 20, "alimentari"),
  ],
  items: [
    line("r4", "LATTE INTERO 1L", 1.59),
    line("r4", "DETERSIVO PIATTI", 2.5, 1, "casa"),
    line("r2", "LATTE INTERO 1L", 1.29),
    line("r1", "LATTE INTERO 1L", 1.49, 2),
    line("r1", "PASTA PENNE 500G", 0.95),
  ],
};

const emptyDataset: Dataset = { ...dataset, receipts: [], items: [] };

const emptyStats: Stats = {
  from: null,
  to: null,
  granularity: "year",
  totals: { total: 0, nReceipts: 0, average: 0 },
  byCategory: [],
  byPeriod: [],
  topMerchants: [],
  bySource: [],
};

/** Mese in corso (per la previsione): 50 € spesi il primo del mese. */
const thisMonth = `${toRomeDateInput().slice(0, 7)}-01T10:00:00Z`;
const historyDataset: Dataset = {
  ...dataset,
  receipts: [receipt("h1", thisMonth, "Coop", 50, "alimentari")],
  items: [],
};

/**
 * Risposte di `/v1/stats/dataset`: il periodo scelto (settembre) e lo storico della previsione
 * (gli altri intervalli). `/v1/stats` serve solo a capire se l'utente non ha scontrini.
 */
function mockDataset(responses: { current: Dataset; history?: Dataset; allTime?: Stats }) {
  const queries: URLSearchParams[] = [];
  server.use(
    http.get("*/v1/stats/dataset", ({ request }) => {
      const query = new URL(request.url).searchParams;
      queries.push(query);
      if (query.get("from")?.startsWith("2026-09")) return HttpResponse.json(responses.current);
      return HttpResponse.json(responses.history ?? historyDataset);
    }),
    http.get("*/v1/stats", () =>
      HttpResponse.json(
        responses.allTime ?? { ...emptyStats, totals: { total: 1, nReceipts: 1, average: 1 } },
      ),
    ),
  );
  return queries;
}

describe("DashboardView", () => {
  it("mostra previsione, risparmio, KPI e grafici calcolati dalle righe", async () => {
    const queries = mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);

    expect(await screen.findByTestId("dashboard-kpi-total")).toHaveTextContent(money(125));
    expect(screen.getByTestId("dashboard-kpi-count")).toHaveTextContent("4");
    expect(screen.getByTestId("dashboard-kpi-average")).toHaveTextContent(money(31.25));
    const kpis = screen.getByRole("region", { name: "Riepilogo del periodo" });
    expect(within(kpis).queryByText("Variazione")).not.toBeInTheDocument();
    expect(queries.map((query) => query.toString())).toContain(
      "from=2026-09-01&to=2026-09-30&limit=1000",
    );

    // Settembre è finito: solo la spesa reale del periodo, senza previsione.
    expect(await screen.findByTestId("forecast-spent")).toHaveTextContent(money(125));
    expect(screen.getByRole("heading", { name: "Spesa nel periodo" })).toBeInTheDocument();
    expect(screen.queryByTestId("forecast-projected")).not.toBeInTheDocument();

    // Latte: (1,49 − 1,29) × 2 + (1,59 − 1,29) = 0,70 €.
    expect(screen.getByTestId("savings-total")).toHaveTextContent(money(0.7));
    const comparison = screen.getByRole("region", { name: "Stesso prodotto, negozi diversi" });
    // Il nome compare nel grafico e nella tabella dei dati.
    expect(within(comparison).getAllByText("Latte intero 1L").length).toBeGreaterThan(0);
    expect(within(comparison).getAllByText("Lidl").length).toBeGreaterThan(0);
    expect(screen.getByTestId("savings-tips")).toHaveTextContent(
      /Latte intero 1L costa il \d+% in meno da Lidl che da Esselunga/,
    );

    const legend = screen.getByTestId("category-legend");
    expect(within(legend).getByText("Carburante")).toBeInTheDocument();
    expect(within(legend).getByText(money(60))).toBeInTheDocument();

    const merchants = screen.getByRole("region", { name: "Esercenti principali" });
    expect(within(merchants).getAllByRole("listitem")).toHaveLength(3);
    expect(within(merchants).queryByText("Senza negozio")).not.toBeInTheDocument();
    const sources = screen.getByRole("region", { name: "Per sorgente" });
    expect(within(sources).getByText(money(60))).toBeInTheDocument();
    const bars = screen.getByRole("region", { name: "Spesa per mese" });
    expect(within(bars).getByRole("rowheader", { name: "settembre 2026" })).toBeInTheDocument();
  });

  it("sul mese in corso mostra lo speso finora e la previsione a fine periodo", async () => {
    nav.search = new URLSearchParams("period=this-month");
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    expect(await screen.findByTestId("forecast-spent")).toHaveTextContent(money(50));
    expect(screen.getByRole("heading", { name: "Previsione del periodo" })).toBeInTheDocument();
    expect(screen.getByTestId("forecast-projected")).toBeInTheDocument();
    expect(screen.getByTestId("forecast-indicative")).toHaveTextContent("Stima indicativa");
  });

  it("al clic su una categoria mostra le sue voci riga per riga, con il totale della fetta", async () => {
    const user = userEvent.setup();
    mockDataset({ current: dataset });
    const view = renderWithQuery(<DashboardView />);
    const rerender = () =>
      view.rerender(
        <QueryClientProvider client={view.queryClient}>
          <DashboardView />
        </QueryClientProvider>,
      );
    const legend = await screen.findByTestId("category-legend");
    // r4 (casa, 30 €): detersivo 2,50 € in casa, latte 1,59 € in alimentari, il resto in casa.
    const casa = within(legend).getByRole("button", { name: /Casa/ });
    expect(casa).toHaveTextContent(money(28.41));
    await user.click(casa);
    // La categoria aperta va nell'URL con una nuova voce di cronologia.
    expect(nav.router.push).toHaveBeenLastCalledWith(
      "/dashboard?period=custom&from=2026-09-01&to=2026-09-30&pie=casa",
      { scroll: false },
    );
    followNavigation(rerender);
    const card = screen.getByRole("region", { name: "Per categoria" });
    const purchase = within(card).getByRole("link", { name: /Detersivo piatti/ });
    expect(purchase).toHaveAttribute("href", "/receipts/r4");
    expect(purchase).toHaveTextContent("20 set 2026");
    expect(purchase).toHaveTextContent("Esselunga");
    expect(
      within(card).getByRole("link", { name: /Altre voci dello scontrino/ }),
    ).toHaveTextContent(money(25.91));
    expect(within(card).queryByText(/Latte intero/)).not.toBeInTheDocument();
    expect(within(card).getByTestId("category-purchases-total")).toHaveTextContent(
      `2 voci · ${money(28.41)}`,
    );
    await user.click(within(card).getByRole("button", { name: "Tutte le categorie" }));
    followNavigation(rerender);
    expect(within(card).getByTestId("category-legend")).toBeInTheDocument();
  });

  it("filtra tutti i grafici per negozio e conserva il filtro cambiando periodo", async () => {
    const user = userEvent.setup();
    mockDataset({ current: dataset });
    const first = renderWithQuery(<DashboardView />);
    await screen.findByTestId("dashboard-kpi-total");
    await openFilters(user);
    await user.selectOptions(screen.getByLabelText("Negozio"), "Lidl");
    // Le scelte sono una bozza: l'URL non cambia finché non si preme "Applica".
    expect(nav.router.replace).not.toHaveBeenCalled();
    await apply(user);
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      "/dashboard?period=custom&from=2026-09-01&to=2026-09-30&store=Lidl",
      { scroll: false },
    );
    first.unmount();

    nav.search = new URLSearchParams("period=custom&from=2026-09-01&to=2026-09-30&store=Lidl");
    renderWithQuery(<DashboardView />);
    expect(await screen.findByTestId("dashboard-kpi-total")).toHaveTextContent(money(15));
    expect(screen.getByTestId("dashboard-kpi-count")).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: "Filtri · 1" })).toBeInTheDocument();
    await openFilters(user);
    await user.click(screen.getByRole("button", { name: "1 anno" }));
    await apply(user);
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      "/dashboard?period=last-12-months&store=Lidl",
      { scroll: false },
    );
  });

  it("con la categoria conta solo le righe di quella categoria", async () => {
    nav.search = new URLSearchParams("period=custom&from=2026-09-01&to=2026-09-30&category=casa");
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    // Solo lo scontrino r4: la riga del detersivo (2,50 €), non il totale di 30 €.
    expect(await screen.findByTestId("dashboard-kpi-total")).toHaveTextContent(money(2.5));
  });

  it("mostra l'indice di evitabilità e, al clic su un livello, i suoi acquisti", async () => {
    const user = userEvent.setup();
    // r3 (carburante, 60 €) essenziale; detersivo utile; r1 superfluo; il resto non classificato.
    const classified: Dataset = {
      ...dataset,
      receipts: dataset.receipts.map((r) =>
        r.id === "r3"
          ? { ...r, avoidability: "essenziale" as const }
          : r.id === "r1"
            ? { ...r, avoidability: "superfluo" as const }
            : r,
      ),
      items: dataset.items.map((i) =>
        i.description === "DETERSIVO PIATTI" ? { ...i, avoidability: "utile" as const } : i,
      ),
    };
    mockDataset({ current: classified });
    const view = renderWithQuery(<DashboardView />);
    const rerender = () =>
      view.rerender(
        <QueryClientProvider client={view.queryClient}>
          <DashboardView />
        </QueryClientProvider>,
      );
    // Classificati: 60 essenziale, 2,50 utile, 20 superfluo → (1,25 + 20) / 82,50 = 26.
    expect(await screen.findByTestId("avoidability-index")).toHaveTextContent("26");
    expect(screen.getByTestId("avoidability-avoidable")).toHaveTextContent(money(21.25));
    expect(screen.getByText(/di spesa non ancora classificata/)).toBeInTheDocument();
    const card = screen.getByRole("region", { name: "Indice di evitabilità" });
    await user.click(within(card).getByRole("button", { name: /Superfluo/ }));
    followNavigation(rerender);
    expect(within(card).getByTestId("avoidability-purchases-total")).toHaveTextContent(money(20));
    expect(within(card).getByRole("link", { name: /Latte intero 1L/ })).toHaveAttribute(
      "href",
      "/receipts/r1",
    );
    await user.click(within(card).getByRole("button", { name: "Tutti i livelli" }));
    followNavigation(rerender);
    expect(within(card).getByTestId("avoidability-index")).toBeInTheDocument();

    const byPeriod = screen.getByRole("region", { name: /Evitabilità per/ });
    await user.click(within(byPeriod).getByRole("button", { name: /Utile/ }));
    followNavigation(rerender);
    expect(within(byPeriod).getByRole("link", { name: /Detersivo/i })).toBeInTheDocument();
  });

  it("dagli acquisti di un livello cambia l'evitabilità di un prodotto con la tendina", async () => {
    const user = userEvent.setup();
    const classified: Dataset = {
      ...dataset,
      receipts: dataset.receipts.map((r) =>
        r.id === "r1" ? { ...r, avoidability: "superfluo" as const } : r,
      ),
    };
    mockDataset({ current: classified });
    const bodies: unknown[] = [];
    server.use(
      http.put("*/v1/avoidability", async ({ request }) => {
        const body = (await request.json()) as { id: string; avoidability: "essenziale" };
        bodies.push(body);
        classified.items = classified.items.map((i) =>
          i.id === body.id ? { ...i, avoidability: body.avoidability } : i,
        );
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const view = renderWithQuery(<DashboardView />);
    const rerender = () =>
      view.rerender(
        <QueryClientProvider client={view.queryClient}>
          <DashboardView />
        </QueryClientProvider>,
      );
    const card = await screen.findByRole("region", { name: "Indice di evitabilità" });
    await user.click(await within(card).findByRole("button", { name: /Superfluo/ }));
    followNavigation(rerender);
    expect(within(card).getByTestId("avoidability-purchases-total")).toHaveTextContent(money(20));
    const picker = within(card).getByRole("combobox", { name: "Evitabilità di Latte intero 1L" });
    expect(picker).toHaveValue("superfluo");
    await user.selectOptions(picker, "essenziale");
    expect(bodies).toEqual([
      { target: "item", id: "r1-LATTE INTERO 1L", avoidability: "essenziale" },
    ]);
    // Il latte (2 × 1,49) lascia subito il superfluo.
    expect(await within(card).findByTestId("avoidability-purchases-total")).toHaveTextContent(
      money(17.02),
    );
    expect(within(card).queryByRole("link", { name: /Latte intero 1L/ })).toBeNull();
  });

  it("senza scontrini per i filtri lo dice e permette di toglierli", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams("period=custom&from=2026-09-01&to=2026-09-30&store=Coop");
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    expect(await screen.findByText("Nessuno scontrino con questi filtri")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Togli i filtri/ }).at(-1)!);
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      "/dashboard?period=custom&from=2026-09-01&to=2026-09-30",
      { scroll: false },
    );
  });

  it("distingue il periodo vuoto dall'utente senza scontrini", async () => {
    mockDataset({ current: emptyDataset });
    const { unmount } = renderWithQuery(<DashboardView />);
    expect(await screen.findByText("Nessuna spesa nel periodo")).toBeInTheDocument();
    expect(screen.queryByTestId("dashboard-kpi-total")).not.toBeInTheDocument();
    unmount();

    mockDataset({ current: emptyDataset, allTime: emptyStats });
    renderWithQuery(<DashboardView />);
    expect(await screen.findByText("Aggiungi il tuo primo scontrino")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aggiungi scontrino" })).toHaveAttribute(
      "href",
      "/add",
    );
    expect(screen.queryByTestId("dashboard-kpi-total")).not.toBeInTheDocument();
  });

  it("mostra l'errore e riprova", async () => {
    const user = userEvent.setup();
    let fail = true;
    server.use(
      http.get("*/v1/stats/dataset", () =>
        fail
          ? HttpResponse.json(
              { error: { code: "INTERNAL", message: "boom", requestId: "r1" } },
              { status: 500 },
            )
          : HttpResponse.json(dataset),
      ),
    );
    renderWithQuery(<DashboardView />);
    const [retry] = await screen.findAllByRole("button", { name: "Riprova" });
    fail = false;
    await user.click(retry);
    expect(await screen.findByTestId("dashboard-kpi-total")).toHaveTextContent(money(125));
  });

  it("scrive il periodo scelto nella query string solo con Applica", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams();
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    await screen.findByTestId("dashboard-kpi-total");
    await openFilters(user);
    await user.click(screen.getByRole("button", { name: "1 anno" }));
    expect(nav.router.replace).not.toHaveBeenCalled();
    await apply(user);
    expect(nav.router.replace).toHaveBeenLastCalledWith("/dashboard?period=last-12-months", {
      scroll: false,
    });
    // Applica chiude il pannello e il focus torna al pulsante.
    expect(screen.queryByRole("button", { name: "Applica" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Filtri/ })).toHaveFocus();
  });

  it("le scorciatoie scelgono gli ultimi mesi fino a quello in corso", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams();
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    await screen.findByTestId("dashboard-kpi-total");
    await openFilters(user);
    expect(screen.getByRole("button", { name: "1 mese" })).toHaveAttribute("aria-pressed", "true");
    // La scorciatoia riempie "Dal" e "Al".
    await user.click(screen.getByRole("button", { name: "6 mesi" }));
    const six = quickRange(6);
    expect(screen.getByLabelText("Dal")).toHaveValue(six.from);
    expect(screen.getByLabelText("Al")).toHaveValue(six.to);
    expect(screen.getByRole("button", { name: "6 mesi" })).toHaveAttribute("aria-pressed", "true");
    // Cambiare una data a mano deseleziona la scorciatoia.
    fireEvent.change(screen.getByLabelText("Dal"), { target: { value: "2026-09-05" } });
    expect(screen.getByRole("button", { name: "6 mesi" })).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "6 mesi" }));
    await apply(user);
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      `/dashboard?${serializeDashboardFilters(filtersFromRange(six))}`,
      { scroll: false },
    );
  });

  it("le frecce spostano il periodo della sua durata, senza superare il mese in corso", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams("period=custom&from=2026-09-01&to=2026-09-30");
    mockDataset({ current: dataset });
    const first = renderWithQuery(<DashboardView />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("settembre 2026");
    await user.click(screen.getByRole("button", { name: "Mese precedente" }));
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      "/dashboard?period=custom&from=2026-08-01&to=2026-08-31",
      { scroll: false },
    );
    first.unmount();
    // Due mesi: si sposta di due.
    nav.search = new URLSearchParams("period=custom&from=2026-07-01&to=2026-08-31");
    const second = renderWithQuery(<DashboardView />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Lug – Ago 2026");
    await user.click(screen.getByRole("button", { name: "Mese precedente" }));
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      "/dashboard?period=custom&from=2026-05-01&to=2026-06-30",
      { scroll: false },
    );
    second.unmount();
    // Sul mese in corso "Mese successivo" è disabilitata.
    nav.search = new URLSearchParams();
    renderWithQuery(<DashboardView />);
    await screen.findByTestId("dashboard-kpi-total");
    expect(screen.getByRole("button", { name: "Mese successivo" })).toBeDisabled();
  });

  it("mostra l'intervallo nel titolo quando non sono mesi interi", async () => {
    nav.search = new URLSearchParams("period=custom&from=2026-09-05&to=2026-09-20");
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("5 – 20 set 2026");
  });

  it("due date di fila si applicano insieme", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams("period=custom");
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    await openFilters(user);
    fireEvent.change(screen.getByLabelText("Dal"), { target: { value: "2026-09-01" } });
    fireEvent.change(screen.getByLabelText("Al"), { target: { value: "2026-09-30" } });
    await apply(user);
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      "/dashboard?period=custom&from=2026-09-01&to=2026-09-30",
      { scroll: false },
    );
  });

  it("Togli i filtri riporta la bozza a un mese, senza negozio né categoria", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams(
      "period=custom&from=2026-09-01&to=2026-09-30&store=Lidl&category=casa",
    );
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("button", { name: "Filtri · 2" })).toBeInTheDocument();
    await openFilters(user);
    await user.click(
      within(screen.getByRole("group", { name: "Filtri" })).getByRole("button", {
        name: "Togli i filtri",
      }),
    );
    expect(screen.getByRole("button", { name: "1 mese" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Negozio")).toHaveValue("");
    expect(screen.getByLabelText("Categoria")).toHaveValue("");
    await apply(user);
    expect(nav.router.replace).toHaveBeenLastCalledWith("/dashboard", { scroll: false });
  });

  it("Esc e il clic fuori chiudono il pannello e scartano la bozza", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams();
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    await screen.findByTestId("dashboard-kpi-total");
    const trigger = screen.getByRole("button", { name: /^Filtri/ });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "1 mese" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "6 mesi" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Applica" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    // La bozza di prima è stata scartata.
    expect(screen.getByRole("button", { name: "1 mese" })).toHaveAttribute("aria-pressed", "true");
    await user.click(document.body);
    expect(screen.queryByRole("button", { name: "Applica" })).not.toBeInTheDocument();
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it("segnala un intervallo al contrario nel pannello e blocca Applica", async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams("period=custom&from=2026-09-30&to=2026-09-01");
    const queries = mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    await openFilters(user);
    expect(
      await screen.findByText("La data finale è prima di quella iniziale."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Applica" })).toBeDisabled();
    // Parte solo lo storico della previsione, non il periodo sbagliato.
    expect(queries.map((query) => query.get("from"))).not.toContain("2026-09-30");
  });

  it("chiude una card, la riapre e ripristina il layout", async () => {
    const user = userEvent.setup();
    mockDataset({ current: dataset });
    renderWithQuery(<DashboardView />);
    const card = await screen.findByRole("region", { name: "Per categoria" });
    expect(within(card).getByTestId("category-legend")).toBeInTheDocument();

    await user.click(within(card).getByRole("button", { name: "Chiudi «Per categoria»" }));
    expect(within(card).queryByTestId("category-legend")).not.toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Apri «Per categoria»" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(window.localStorage.getItem("pitock.dashboard.layout.v1")).toContain("by-category");

    await user.click(screen.getByRole("button", { name: "Ripristina layout" }));
    expect(within(card).getByTestId("category-legend")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ripristina layout" })).not.toBeInTheDocument();
    expect(window.localStorage.getItem("pitock.dashboard.layout.v1")).toBeNull();
  });

  it("mostra le card nell'ordine salvato, con le nuove in coda", async () => {
    window.localStorage.setItem(
      "pitock.dashboard.layout.v1",
      JSON.stringify({
        order: { overview: ["by-source", "gone", "top-merchants"] },
        collapsed: [],
      }),
    );
    mockDataset({ current: dataset });
    const { container } = renderWithQuery(<DashboardView />);
    await screen.findByRole("region", { name: "Per categoria" });
    const section = container.querySelector("section[aria-labelledby=overview-heading]")!;
    const ids = [...section.querySelectorAll("[data-card-id]")].map((el) =>
      el.getAttribute("data-card-id"),
    );
    expect(ids).toEqual([
      "by-source",
      "top-merchants",
      "by-period",
      "by-category",
      "flow",
      "calendar",
    ]);
    expect(
      within(section as HTMLElement).getByRole("button", { name: "Sposta Per categoria" }),
    ).toBeInTheDocument();
  });
});
