import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReceiptDetailView, ReceiptViewer } from "@/features/receipts";
import { createMockAuthProvider } from "@/lib/auth/mock-auth";
import { createMockAccessToken } from "@/lib/auth/mock-session";
import type { components } from "@/lib/api/schema";
import { mockTiming } from "@/mocks";
import { server, setupMswServer } from "../helpers/msw-server";
import { renderWithQuery } from "../helpers/render";

type Schemas = components["schemas"];

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
}));
const provider = vi.hoisted(() => ({ current: null as unknown }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/env", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/env")>();
  return {
    ...original,
    env: { ...original.env, NEXT_PUBLIC_SUPABASE_URL: "https://proj.supabase.co" },
  };
});
vi.mock("@/lib/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth")>()),
  getAuthProvider: () => provider.current,
}));

setupMswServer();

// "byok…": l'utente finto ha una chiave per ogni provider (rielaborazione con un altro modello).
const EMAIL = "byok@pitock.test";

beforeEach(async () => {
  vi.clearAllMocks();
  mockTiming.startMs = 0;
  mockTiming.doneMs = 0;
  const auth = createMockAuthProvider();
  provider.current = auth;
  await auth.signIn(EMAIL, "x");
});

/** Id di uno scontrino di esempio con i filtri dati. */
async function sampleId(query: string): Promise<string> {
  const response = await fetch(`http://api.test/v1/receipts?${query}`, {
    headers: { Authorization: `Bearer ${createMockAccessToken(EMAIL)}` },
  });
  const list = (await response.json()) as Schemas["ReceiptList"];
  return list.items[0].id;
}

describe("ReceiptDetailView", () => {
  it("salva la correzione con PATCH e aggiorna lo storico", async () => {
    const user = userEvent.setup();
    const id = await sampleId("source=file&status=extracted");
    let body: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "PATCH") body = await request.clone().json();
    });
    renderWithQuery(<ReceiptDetailView id={id} />);

    const total = await screen.findByLabelText("Totale");
    await user.clear(total);
    await user.type(total, "42,10");
    await user.click(screen.getByRole("button", { name: "Salva modifiche" }));

    await waitFor(() => expect(body).toMatchObject({ total: 42.1 }));
    const history = await screen.findByTestId("extraction-history");
    await waitFor(() => expect(within(history).getByText("Modificata")).toBeInTheDocument());
    expect(screen.getByLabelText("Totale")).toHaveValue("42,10");
    server.events.removeAllListeners();
  });

  it("mostra gli errori del form senza chiamare il backend", async () => {
    const user = userEvent.setup();
    const id = await sampleId("status=extracted");
    const patch = vi.fn();
    server.use(http.patch("*/v1/extractions/:id", patch));
    renderWithQuery(<ReceiptDetailView id={id} />);
    const merchant = await screen.findByLabelText("Esercente");
    await user.clear(merchant);
    await user.click(screen.getByRole("button", { name: "Salva modifiche" }));
    expect(await screen.findByText("Inserisci il nome dell'esercente.")).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it("Indietro torna alla pagina precedente dell'app, o all'elenco se non ce n'è una", async () => {
    const user = userEvent.setup();
    const id = await sampleId("status=extracted");
    // jsdom non ha la Navigation API: la si simula.
    const navigation = { canGoBack: true, currentEntry: { index: 1 }, entries: () => [] };
    vi.stubGlobal("navigation", navigation);
    try {
      renderWithQuery(<ReceiptDetailView id={id} />);
      const back = await screen.findByRole("button", { name: "Indietro" });
      await user.click(back);
      expect(router.back).toHaveBeenCalledOnce();
      expect(router.push).not.toHaveBeenCalled();

      navigation.canGoBack = false;
      await user.click(back);
      expect(router.push).toHaveBeenCalledWith("/receipts");
      expect(router.back).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("con ?edit=1 porta il focus sul primo campo", async () => {
    const id = await sampleId("status=extracted");
    renderWithQuery(<ReceiptDetailView id={id} edit />);
    const merchant = await screen.findByLabelText("Esercente");
    await waitFor(() => expect(merchant).toHaveFocus());
  });

  it("rilancia l'estrazione con provider e modello scelti", async () => {
    const user = userEvent.setup();
    const id = await sampleId("source=camera&status=extracted");
    let body: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.url.endsWith("/reextract")) body = await request.clone().json();
    });
    renderWithQuery(<ReceiptDetailView id={id} />);
    await user.click(await screen.findByRole("button", { name: "Rilancia estrazione" }));
    const dialog = await screen.findByRole("dialog");
    await user.selectOptions(within(dialog).getByLabelText("Provider"), "openrouter");
    await user.type(within(dialog).getByLabelText(/Modello/), "x/modello");
    await user.click(within(dialog).getByRole("button", { name: "Rilancia" }));
    await waitFor(() => expect(body).toEqual({ provider: "openrouter", model: "x/modello" }));
    await waitFor(() => expect(screen.getAllByTestId("extraction-history-item")).toHaveLength(2));
    server.events.removeAllListeners();
  });

  it("elimina dopo la conferma e torna alla lista", async () => {
    const user = userEvent.setup();
    const id = await sampleId("status=extracted");
    renderWithQuery(<ReceiptDetailView id={id} />);
    await user.click(await screen.findByRole("button", { name: "Elimina" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Elimina" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/receipts"));
  });

  it("per uno scontrino fallito mostra il motivo e il link alle impostazioni", async () => {
    const id = await sampleId("status=failed");
    renderWithQuery(<ReceiptDetailView id={id} />);
    expect(await screen.findByText("Estrazione non riuscita")).toBeInTheDocument();
    expect(screen.getByText("Non sembra uno scontrino.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Esercente")).not.toBeInTheDocument();
  });

  it("uno scontrino inesistente mostra il messaggio di non trovato", async () => {
    renderWithQuery(<ReceiptDetailView id="00000000-0000-4000-8000-000000000999" />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Scontrino non trovato" }),
    ).toBeInTheDocument();
  });
});

const authHeaders = () => ({ Authorization: `Bearer ${createMockAccessToken(EMAIL)}` });

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`http://api.test${path}`, { headers: authHeaders() });
  return (await response.json()) as T;
}

/** Primo scontrino con file nello stato dato (giallo = attention, verde = ok). */
async function receiptWith(review: "attention" | "ok"): Promise<string> {
  const list = await getJson<Schemas["ReceiptList"]>("/v1/receipts?status=extracted&limit=100");
  const found = list.items.find((i) => i.source !== "manual" && i.review === review);
  if (!found) throw new Error(`nessuno scontrino ${review}`);
  return found.id;
}

describe("salva → rilancia → verde", () => {
  const reextractCalls = (calls: unknown[]) => calls.length;

  function capture() {
    const calls: { url: string; body: unknown }[] = [];
    server.events.on("request:start", async ({ request }) => {
      if (request.method !== "GET") {
        calls.push({
          url: `${request.method} ${new URL(request.url).pathname}`,
          body: await request
            .clone()
            .json()
            .catch(() => null),
        });
      }
    });
    return calls;
  }

  it("giallo → correzione → salva → rilancio → verde in dettaglio e in lista; l'utente vince", async () => {
    const user = userEvent.setup();
    const id = await receiptWith("attention");
    const before = await getJson<Schemas["ReceiptDetail"]>(`/v1/receipts/${id}`);
    expect(before.extraction?.review).toBe("attention");
    const calls = capture();
    renderWithQuery(<ReceiptDetailView id={id} />);

    const total = await screen.findByLabelText("Totale");
    await user.clear(total);
    await user.type(total, "42,10");
    await user.click(screen.getByRole("button", { name: "Salva modifiche" }));

    await waitFor(() =>
      expect(calls.map((c) => c.url)).toEqual([
        expect.stringMatching(/^PATCH .*extractions/),
        expect.stringMatching(/^POST .*reextract$/),
      ]),
    );
    expect(calls[1]?.body).toEqual({ confirmCurrent: true });
    // Il modello avrebbe dato un altro totale: resta quello dell'utente, ed è verde.
    const after = await getJson<Schemas["ReceiptDetail"]>(`/v1/receipts/${id}`);
    expect(after.extraction).toMatchObject({ total: 42.1, review: "ok" });
    expect(after.extraction?.id).not.toBe(before.extraction?.id);
    const list = await getJson<Schemas["ReceiptList"]>("/v1/receipts?status=extracted&limit=100");
    expect(list.items.find((i) => i.id === id)?.review).toBe("ok");
    expect(await screen.findByText("Pronto", { selector: "[data-review]" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Salva modifiche" })).toBeEnabled();
    server.events.removeAllListeners();
  });

  it("una riga eliminata dall'utente non ricompare dopo il rilancio", async () => {
    const user = userEvent.setup();
    const id = await receiptWith("attention");
    renderWithQuery(<ReceiptDetailView id={id} />);
    await user.click(await screen.findByRole("button", { name: /^Righe/, expanded: false }));
    const add = await screen.findByRole("button", { name: "Aggiungi riga" });
    // Una riga nuova si apre subito: ne basta una alla volta.
    await user.click(add);
    await user.type(screen.getByLabelText("Descrizione"), "Pane");
    await user.click(add);
    await user.type(screen.getByLabelText("Descrizione"), "Latte");
    // Pane (riga 1) viene tolta.
    await user.click(
      within(screen.getByRole("group", { name: "Riga 1" })).getByRole("button", {
        expanded: false,
      }),
    );
    await user.click(screen.getByRole("button", { name: "Rimuovi la riga 1" }));
    await user.click(screen.getByRole("button", { name: "Salva modifiche" }));
    await waitFor(async () => {
      const after = await getJson<Schemas["ReceiptDetail"]>(`/v1/receipts/${id}`);
      expect(after.extraction?.review).toBe("ok");
      expect(after.items.map((i) => i.description)).toEqual(["Latte"]);
    });
  });

  it("mostra Salvataggio… e poi Rilancio estrazione…, senza doppi invii", async () => {
    const user = userEvent.setup();
    const id = await receiptWith("attention");
    let reextracts = 0;
    server.use(
      http.post("*/v1/receipts/:id/reextract", async () => {
        reextracts += 1;
        await new Promise((r) => setTimeout(r, 150));
        return HttpResponse.json({ status: "uploaded" }, { status: 202 });
      }),
    );
    renderWithQuery(<ReceiptDetailView id={id} />);
    const save = await screen.findByRole("button", { name: "Salva modifiche" });
    await user.dblClick(save);
    expect(await screen.findByRole("button", { name: "Rilancio estrazione…" })).toBeDisabled();
    await waitFor(() => expect(reextracts).toBe(1));
  });

  it("rilancio fallito: correzioni salvate, resta giallo, Riprova funziona", async () => {
    const user = userEvent.setup();
    const id = await receiptWith("attention");
    server.use(
      http.post(
        "*/v1/receipts/:id/reextract",
        () => HttpResponse.json({ error: { code: "INTERNAL", message: "boom" } }, { status: 500 }),
        { once: true },
      ),
    );
    renderWithQuery(<ReceiptDetailView id={id} />);
    const total = await screen.findByLabelText("Totale");
    await user.clear(total);
    await user.type(total, "13,00");
    await user.click(screen.getByRole("button", { name: "Salva modifiche" }));

    expect(await screen.findByText("Rilancio non riuscito")).toBeInTheDocument();
    const saved = await getJson<Schemas["ReceiptDetail"]>(`/v1/receipts/${id}`);
    expect(saved.extraction).toMatchObject({ total: 13, review: "attention" });

    await user.click(screen.getByRole("button", { name: "Riprova" }));
    await waitFor(async () => {
      const after = await getJson<Schemas["ReceiptDetail"]>(`/v1/receipts/${id}`);
      expect(after.extraction).toMatchObject({ total: 13, review: "ok" });
    });
    expect(screen.queryByText("Rilancio non riuscito")).not.toBeInTheDocument();
  });

  it("scontrino già verde: salva e basta, nessun rilancio", async () => {
    const user = userEvent.setup();
    const id = await receiptWith("ok");
    const calls = capture();
    renderWithQuery(<ReceiptDetailView id={id} />);
    const total = await screen.findByLabelText("Totale");
    await user.clear(total);
    await user.type(total, "20,00");
    await user.click(screen.getByRole("button", { name: "Salva modifiche" }));
    await waitFor(() =>
      expect(calls.map((c) => c.url)).toEqual([expect.stringMatching(/^PATCH /)]),
    );
    expect(reextractCalls(calls.filter((c) => c.url.includes("reextract")))).toBe(0);
    server.events.removeAllListeners();
  });
});

describe("ReceiptViewer", () => {
  const receipt: Schemas["Receipt"] = {
    id: "r1",
    source: "file",
    status: "extracted",
    originalFilename: "a.jpg",
    sha256: null,
    mimeType: "image/jpeg",
    sizeBytes: 10,
    capturedAt: null,
    errorCode: null,
    createdAt: "2026-10-01T00:00:00Z",
    updatedAt: "2026-10-01T00:00:00Z",
  };

  it("mostra l'immagine con lo zoom", async () => {
    const user = userEvent.setup();
    renderWithQuery(
      <ReceiptViewer
        receipt={receipt}
        fileUrl="https://proj.supabase.co/storage/v1/object/sign/receipts/u/a.jpg?token=t"
      />,
    );
    const image = screen.getByRole("img", { name: "Immagine dello scontrino" });
    expect(image).toHaveAttribute(
      "src",
      "https://proj.supabase.co/storage/v1/object/sign/receipts/u/a.jpg?token=t",
    );
    await user.click(screen.getByRole("button", { name: "Ingrandisci" }));
    expect(image).toHaveStyle({ width: "150%" });
    expect(screen.getByText("Zoom 150%")).toBeInTheDocument();
  });

  it("incorpora i PDF", () => {
    renderWithQuery(
      <ReceiptViewer
        receipt={{ ...receipt, mimeType: "application/pdf" }}
        fileUrl="https://proj.supabase.co/storage/v1/object/sign/receipts/u/a.pdf?token=t"
      />,
    );
    expect(screen.getByTitle("PDF dello scontrino")).toHaveAttribute(
      "src",
      "https://proj.supabase.co/storage/v1/object/sign/receipts/u/a.pdf?token=t",
    );
  });

  it("non usa URL non sicuri e riconosce i manuali", () => {
    const { unmount } = renderWithQuery(
      <ReceiptViewer receipt={receipt} fileUrl="https://evil.test/a.jpg" />,
    );
    expect(screen.getByText("File non disponibile")).toBeInTheDocument();
    unmount();
    renderWithQuery(<ReceiptViewer receipt={{ ...receipt, source: "manual" }} />);
    expect(screen.getByText("Inserito a mano")).toBeInTheDocument();
  });
});
