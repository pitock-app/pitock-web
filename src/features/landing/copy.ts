/** Testi della landing pubblica, in italiano e inglese. */
export type LandingLang = "it" | "en";

const itCopy = {
  meta: {
    title: "Pitock · Scontrini in chiaro, spese sotto controllo",
    description:
      "Fotografa gli scontrini: l'IA li legge, Pitock ti mostra dove vanno i soldi e dove potresti spendere meno.",
  },
  nav: {
    features: "Funzioni",
    how: "Come funziona",
    privacy: "Privacy",
    faq: "FAQ",
    login: "Accedi",
    register: "Crea un account",
    language: "Lingua",
    skip: "Vai al contenuto",
  },
  hero: {
    eyebrow: "Dal cassetto degli scontrini ai numeri veri",
    title: ["Fotografa lo scontrino.", "Pitock fa i conti."],
    subtitle:
      "Un'IA legge negozio, prodotti e prezzi. Tu vedi dove vanno i soldi, cosa potevi evitare e dove lo stesso prodotto costa meno.",
    primary: "Accedi",
    secondary: "Crea un account gratis",
    note: "Web app installabile · App Android · Tema chiaro e scuro",
  },
  mock: {
    store: "Supermercato Centrale",
    items: [
      ["Latte intero 1 L", "1,29"],
      ["Pane di semola", "2,10"],
      ["Parmigiano 300 g", "6,90"],
      ["Caffè macinato", "3,49"],
    ],
    total: "Totale",
    totalValue: "13,78",
    reading: "Lettura IA…",
    month: "Questo mese",
    monthValue: "€ 412,60",
    saved: "−8% rispetto al mese scorso",
    avoidable: "Evitabile",
  },
  how: {
    eyebrow: "Come funziona",
    title: "Tre passi, zero fogli di calcolo.",
    steps: [
      {
        title: "Scatta o carica",
        text: "Foto dal telefono, PDF, file trascinati o condivisi da altre app. Anche tanti insieme, anche HEIC.",
      },
      {
        title: "L'IA legge",
        text: "Negozio, data, prodotti, quantità e prezzi diventano dati. I doppioni vengono riconosciuti e tutto resta modificabile.",
      },
      {
        title: "Tu scopri",
        text: "Dashboard, confronti di prezzo, previsioni e consigli costruiti solo sui tuoi scontrini.",
      },
    ],
  },
  features: {
    eyebrow: "Funzioni",
    title: "Tutto quello che il tuo scontrino non ti dice.",
    items: [
      {
        icon: "chart",
        title: "Dashboard che si spiega",
        text: "Categorie, negozi, calendario della spesa, KPI e previsione di fine mese. Clicca un grafico e vedi gli acquisti dietro.",
      },
      {
        icon: "tag",
        title: "Prezzi sotto la lente",
        text: "Storico del prezzo di ogni prodotto, prezzo al chilo e al litro, confronto tra negozi e la tua inflazione personale.",
      },
      {
        icon: "scale",
        title: "Essenziale, utile, superfluo",
        text: "Ogni acquisto ha un grado di evitabilità: scopri quanto della spesa potevi lasciare sullo scaffale.",
      },
      {
        icon: "chat",
        title: "Chiedi a Pitock",
        text: "«Quanto ho speso di carne questo mese?» Risposte in linguaggio naturale, con grafici e numeri verificati sui tuoi dati.",
      },
      {
        icon: "bank",
        title: "Riconciliazione bancaria",
        text: "Carica i CSV di conti e carte: Pitock abbina i movimenti agli scontrini e non conta mai due volte la stessa spesa.",
      },
      {
        icon: "key",
        title: "La tua IA, se vuoi",
        text: "Usa il modello della piattaforma o la tua chiave Anthropic, OpenAI o OpenRouter, con consumo e costi sempre visibili.",
      },
    ],
  },
  chat: {
    eyebrow: "Chiedi a Pitock",
    title: "Fai domande ai tuoi scontrini.",
    text: "Niente filtri da imparare: scrivi come parli. I numeri arrivano dai tuoi dati, e se non si possono verificare te lo diciamo.",
    question: "Dove faccio la spesa più spesso?",
    answer:
      "Negli ultimi 3 mesi sei andato 14 volte al Supermercato Centrale (€ 486) e 6 volte al Mercato Rionale (€ 132).",
  },
  privacy: {
    eyebrow: "Privacy",
    title: "I tuoi soldi sono affari tuoi.",
    items: [
      {
        title: "Niente profilazione",
        text: "Solo cookie tecnici di sessione. Nessuna pubblicità, nessun tracciamento.",
      },
      {
        title: "Dati minimi",
        text: "Codici fiscali, nomi e numeri di carte non vengono estratti. Le chiavi API sono cifrate.",
      },
      {
        title: "Sempre tuoi",
        text: "Scarica tutti i tuoi dati o cancella l'account in un clic, file compresi.",
      },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: "Domande frequenti",
    items: [
      [
        "Cosa vuol dire Pitock?",
        "Viene dal piemontese pitòch, «tirchio». Un complimento, per chi vuole sapere dove finisce ogni euro.",
      ],
      [
        "L'IA può sbagliare?",
        "Sì, a volte. Per questo ogni scontrino resta modificabile e puoi rileggerlo con un altro modello.",
      ],
      [
        "Funziona con qualsiasi scontrino?",
        "Con foto, PDF e immagini di scontrini e fatture, anche lunghi o in più pezzi. Puoi sempre inserire una spesa a mano.",
      ],
      [
        "Su quali dispositivi?",
        "Da qualsiasi browser, come web app installabile, e con l'app Android. Puoi condividere uno scontrino da altre app direttamente in Pitock.",
      ],
    ],
  },
  cta: {
    title: "Il prossimo scontrino non finisce nel cassetto.",
    text: "Accedi e inizia a vedere dove vanno davvero i tuoi soldi.",
  },
  footer: {
    legal: "Termini e privacy",
    rights: "Pitock",
  },
};

export type LandingCopy = typeof itCopy;

const enCopy: LandingCopy = {
  meta: {
    title: "Pitock · Receipts made clear, spending under control",
    description:
      "Snap your receipts: AI reads them, Pitock shows where your money goes and where you could spend less.",
  },
  nav: {
    features: "Features",
    how: "How it works",
    privacy: "Privacy",
    faq: "FAQ",
    login: "Log in",
    register: "Create an account",
    language: "Language",
    skip: "Skip to content",
  },
  hero: {
    eyebrow: "From the receipt drawer to real numbers",
    title: ["Snap the receipt.", "Pitock does the math."],
    subtitle:
      "AI reads the store, products and prices. You see where your money goes, what you could have skipped and where the same product costs less.",
    primary: "Log in",
    secondary: "Create a free account",
    note: "Installable web app · Android app · Light and dark theme",
  },
  mock: {
    store: "Central Market",
    items: [
      ["Whole milk 1 L", "1.29"],
      ["Sourdough bread", "2.10"],
      ["Parmesan 300 g", "6.90"],
      ["Ground coffee", "3.49"],
    ],
    total: "Total",
    totalValue: "13.78",
    reading: "AI reading…",
    month: "This month",
    monthValue: "€412.60",
    saved: "−8% vs last month",
    avoidable: "Avoidable",
  },
  how: {
    eyebrow: "How it works",
    title: "Three steps, zero spreadsheets.",
    steps: [
      {
        title: "Snap or upload",
        text: "Phone photos, PDFs, dropped files or files shared from other apps. Many at once, HEIC included.",
      },
      {
        title: "AI reads it",
        text: "Store, date, products, quantities and prices become data. Duplicates are caught and everything stays editable.",
      },
      {
        title: "You find out",
        text: "Dashboards, price comparisons, forecasts and tips built only on your own receipts.",
      },
    ],
  },
  features: {
    eyebrow: "Features",
    title: "Everything your receipt doesn't tell you.",
    items: [
      {
        icon: "chart",
        title: "A dashboard that explains itself",
        text: "Categories, stores, a spending calendar, KPIs and an end-of-month forecast. Click a chart to see the purchases behind it.",
      },
      {
        icon: "tag",
        title: "Prices under the lens",
        text: "Price history for every product, price per kilo and litre, store comparison and your personal inflation.",
      },
      {
        icon: "scale",
        title: "Essential, useful, superfluous",
        text: "Every purchase gets an avoidability level: see how much of your shopping could have stayed on the shelf.",
      },
      {
        icon: "chat",
        title: "Ask Pitock",
        text: "“How much did I spend on meat this month?” Plain-language answers with charts and numbers checked against your data.",
      },
      {
        icon: "bank",
        title: "Bank reconciliation",
        text: "Upload CSVs from accounts and cards: Pitock matches transactions to receipts and never counts the same expense twice.",
      },
      {
        icon: "key",
        title: "Your own AI, if you like",
        text: "Use the platform model or your own Anthropic, OpenAI or OpenRouter key, with usage and costs always visible.",
      },
    ],
  },
  chat: {
    eyebrow: "Ask Pitock",
    title: "Ask your receipts anything.",
    text: "No filters to learn: write the way you talk. Numbers come from your data, and if they can't be checked, we tell you.",
    question: "Where do I shop most often?",
    answer:
      "In the last 3 months you went to Central Market 14 times (€486) and to the Corner Market 6 times (€132).",
  },
  privacy: {
    eyebrow: "Privacy",
    title: "Your money is your business.",
    items: [
      {
        title: "No profiling",
        text: "Only technical session cookies. No ads, no tracking.",
      },
      {
        title: "Minimal data",
        text: "Tax codes, names and card numbers are never extracted. API keys are stored encrypted.",
      },
      {
        title: "Always yours",
        text: "Download all your data or delete your account in one click, files included.",
      },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: "Frequently asked questions",
    items: [
      [
        "What does Pitock mean?",
        "It comes from the Piedmontese pitòch, “stingy”. A compliment, for anyone who wants to know where every euro goes.",
      ],
      [
        "Can the AI get it wrong?",
        "Yes, sometimes. That's why every receipt stays editable and you can re-read it with another model.",
      ],
      [
        "Does it work with any receipt?",
        "With photos, PDFs and images of receipts and invoices, even long ones or ones in several pieces. You can always add an expense by hand.",
      ],
      [
        "Which devices?",
        "Any browser, as an installable web app, and with the Android app. You can share a receipt from other apps straight into Pitock.",
      ],
    ],
  },
  cta: {
    title: "Your next receipt won't end up in a drawer.",
    text: "Log in and start seeing where your money really goes.",
  },
  footer: {
    legal: "Terms and privacy",
    rights: "Pitock",
  },
};

export const landingCopy: Record<LandingLang, LandingCopy> = { it: itCopy, en: enCopy };

/** `?lang=` vince; altrimenti la prima lingua del browser; italiano di default. */
export function resolveLandingLang(
  param: string | string[] | undefined,
  acceptLanguage: string | null,
): LandingLang {
  if (param === "it" || param === "en") return param;
  const preferred = acceptLanguage?.trim().slice(0, 2).toLowerCase();
  return preferred && preferred !== "it" ? "en" : "it";
}
