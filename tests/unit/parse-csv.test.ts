import { describe, expect, it } from "vitest";
import { parseCsv } from "@/mocks/parse-csv";

describe("parseCsv", () => {
  it("riconosce il punto e virgola (UniCredit) e toglie il BOM", () => {
    const csv =
      "﻿Data;Descrizione;Importo\r\n01/12/2026;ENEL;-12,50\r\n02/12/2026;STIPENDIO;1500,00\r\n";
    expect(parseCsv(csv)).toEqual({
      headers: ["Data", "Descrizione", "Importo"],
      rows: [
        ["01/12/2026", "ENEL", "-12,50"],
        ["02/12/2026", "STIPENDIO", "1500,00"],
      ],
    });
  });

  it("riconosce la virgola (Revolut) e i campi tra virgolette", () => {
    const csv = 'Type,Description,Amount\nCARD_PAYMENT,"Bar, ""Da Gino""\nTorino",-3.20\n\n';
    expect(parseCsv(csv).rows).toEqual([["CARD_PAYMENT", 'Bar, "Da Gino"\nTorino', "-3.20"]]);
  });

  it("rifiuta un file che non è un CSV", () => {
    expect(() => parseCsv("solo testo senza colonne")).toThrow();
    expect(() => parseCsv("")).toThrow();
  });
});
