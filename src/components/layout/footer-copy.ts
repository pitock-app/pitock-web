export type FooterLang = "it" | "en";

export const footerCopy = {
  it: {
    label: "Note legali",
    privacy: "Privacy",
    cookie: "Cookie",
    terms: "Termini",
    android: "Scarica per Android",
  },
  en: {
    label: "Legal notices",
    privacy: "Privacy",
    cookie: "Cookies",
    terms: "Terms",
    android: "Get it for Android",
  },
} satisfies Record<FooterLang, Record<string, string>>;
