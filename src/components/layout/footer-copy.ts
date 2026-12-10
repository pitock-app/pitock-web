export type FooterLang = "it" | "en";

export const footerCopy = {
  it: { label: "Note legali", privacy: "Privacy", cookie: "Cookie", terms: "Termini" },
  en: { label: "Legal notices", privacy: "Privacy", cookie: "Cookies", terms: "Terms" },
} satisfies Record<FooterLang, Record<string, string>>;
