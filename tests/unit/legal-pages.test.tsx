import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import CookiePage from "@/app/cookie/page";
import LegalPage from "@/app/legal/page";
import { LEGAL_VERSION } from "@/lib/legal";

describe("pagine legali", () => {
  const legal = renderToStaticMarkup(<LegalPage />);

  it("espone le ancore usate dai link", () => {
    for (const id of ["privacy", "termini", "uso", "privacy-en"]) {
      expect(legal).toContain(`id="${id}"`);
    }
    expect(legal).toContain(LEGAL_VERSION);
  });

  it("non cita il reset password", () => {
    expect(legal.toLowerCase()).not.toContain("reimpostazione della password");
    expect(legal.toLowerCase()).not.toContain("password reset");
  });

  it("la quota inclusa va ad Anthropic e non c'e' piu' nessun backup", () => {
    expect(legal).toContain("vengono inviati ad Anthropic (modello Claude Haiku 4.5)");
    expect(legal).toContain("data is sent to Anthropic (Claude Haiku 4.5 model)");
    expect(legal).not.toMatch(/passano da OpenRouter \(USA\)|data goes through OpenRouter/);
    expect(legal.toLowerCase()).not.toContain("nessun backup");
  });

  it("la cookie policy elenca i cookie", () => {
    const cookie = renderToStaticMarkup(<CookiePage />);
    expect(cookie).toContain("sb-&lt;ref&gt;-auth-token");
    expect(cookie).toContain("pitock.dashboard.layout.v1");
  });
});
