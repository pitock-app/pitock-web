import type { Metadata } from "next";

export const metadata: Metadata = { title: "Termini e privacy" };

/** Versione del testo: deve coincidere con `consent_version` in RegisterForm. */
const LEGAL_VERSION = "2026-12";

const OWNER = "Michele Cocca, Via Millefonti 26, 10128 Torino, Italia";
const EMAIL = "michelecocca.mc@gmail.com";

type Section = { id: string; title: string; paragraphs: string[] };

const privacyIt: Section[] = [
  {
    id: "privacy",
    title: "Informativa privacy",
    paragraphs: [
      "Ultimo aggiornamento: 9 dicembre 2026.",
      `Pitock ("noi", "l'app") raccoglie gli scontrini e i movimenti dei conti dell'utente, ne estrae i dati con un modello di intelligenza artificiale e mostra dove vanno i soldi. Titolare del trattamento è ${OWNER} (persona fisica). Questa informativa (artt. 13-14 GDPR) spiega quali dati raccogliamo, come li usiamo e quali scelte hai.`,
    ],
  },
  {
    id: "dati",
    title: "1. Dati che raccogliamo",
    paragraphs: [
      "Solo i dati necessari a far funzionare l'app:",
      "Account: indirizzo email e password, gestiti da Supabase Auth. La password non è mai salvata in chiaro.",
      "Scontrini: le foto e i PDF che carichi, i dati estratti (esercente, data, importi, prodotti, categorie), gli scontrini inseriti a mano e le tue correzioni. Codici fiscali, nomi di persone e numeri di carte non vengono estratti.",
      "Conti: i nomi dei conti che aggiungi e gli estratti conto che carichi (CSV, Excel, PDF, Markdown), con data, importo, descrizione e controparte di ogni movimento. Pitock non si collega alla banca e non chiede mai le credenziali bancarie.",
      "Chat: le domande che fai sulle tue spese e le risposte.",
      "Chiavi API: se usi una tua chiave di un provider di IA, la salviamo cifrata e la mostriamo solo con le ultime 4 cifre.",
      "Registro dell'IA: per ogni chiamata al modello, operazione, modello, token, costo stimato ed esito.",
      "Dati tecnici: log del server (indirizzo IP, richiesta, orario) per sicurezza e correzione degli errori.",
      "Gli scontrini di farmacia o simili possono rivelare dati sulla salute (art. 9 GDPR): li trattiamo solo con il tuo consenso esplicito, dato alla registrazione.",
      "Non raccogliamo identificativi pubblicitari, posizione o contatti. L'app Android usa la fotocamera solo quando scatti la foto di uno scontrino.",
    ],
  },
  {
    id: "uso",
    title: "2. Come usiamo i dati",
    paragraphs: [
      "Lettura con l'IA: immagini e PDF degli scontrini, estratti conto in PDF, descrizioni dei movimenti (per assegnare categoria ed esercente) e domande alla chat vengono inviati a un modello di IA. Con la quota inclusa (Pitock AI) passano da OpenRouter, che li inoltra al provider del modello (per esempio Anthropic, OpenAI o Google). Con la tua chiave vanno al provider che hai scelto (Anthropic, OpenAI o OpenRouter), secondo i suoi termini. I risultati possono contenere errori e sono modificabili.",
      "Archiviazione: dati e file stanno in un database PostgreSQL e in uno storage Supabase, separati per utente con Row-Level Security.",
      "Statistiche: dashboard, previsioni e consigli sono calcolati dai tuoi dati e solo per te.",
      "Email: solo email di servizio (conferma dell'indirizzo, reimpostazione della password), inviate tramite Supabase. Nessuna email promozionale.",
      "Basi giuridiche: esecuzione del contratto per erogare il servizio (art. 6.1.b); consenso esplicito per i dati sulla salute (art. 9.2.a), revocabile in ogni momento scrivendoci o cancellando l'account; obblighi di legge e legittimo interesse alla sicurezza del servizio (art. 6.1.c e 6.1.f).",
    ],
  },
  {
    id: "fornitori",
    title: "3. Servizi di terze parti",
    paragraphs: [
      "Per far funzionare l'app ci affidiamo a questi fornitori, che trattano i dati per nostro conto (responsabili del trattamento):",
      "Supabase: database, file e autenticazione, nell'Unione Europea dove disponibile.",
      "Vercel: hosting del sito e dell'API; l'API gira nell'Unione Europea (Francoforte).",
      "Inngest: elaborazioni in background; riceve solo identificativi tecnici, non il contenuto degli scontrini.",
      "OpenRouter e i provider di IA indicati sopra: lettura degli scontrini, degli estratti conto e risposte della chat. Conservazione dei dati e uso per l'addestramento dipendono dal provider che serve il modello: consulta le loro informative.",
      "Google Play: distribuzione dell'app Android.",
      "Alcuni fornitori hanno sede negli Stati Uniti: il trasferimento avviene in base al Data Privacy Framework UE-USA o alle clausole contrattuali tipo della Commissione europea. Ogni fornitore tratta i dati secondo la propria informativa.",
    ],
  },
  {
    id: "mai",
    title: "4. Cosa non facciamo mai",
    paragraphs: [
      "Non usiamo i tuoi dati per pubblicità o profilazione.",
      "Non vendiamo i tuoi dati personali.",
      "Non usiamo strumenti di tracciamento né cookie di analisi.",
      "Non usiamo i tuoi dati per addestrare modelli di IA.",
    ],
  },
  {
    id: "sicurezza",
    title: "5. Sicurezza",
    paragraphs: [
      "Tutti i dati viaggiano in HTTPS. L'accesso al database è limitato da policy Row-Level Security: ogni utente vede solo i propri dati. I file sono privati e si aprono solo con link firmati a breve scadenza. Le chiavi API sono cifrate con AES-256-GCM. Nell'app Android la sessione è salvata nell'archivio sicuro del telefono.",
    ],
  },
  {
    id: "conservazione",
    title: "6. Conservazione e cancellazione",
    paragraphs: [
      "Conserviamo i dati finché l'account è attivo. Puoi eliminare l'account e tutti i dati collegati, file compresi, in qualunque momento da Impostazioni › Account › Elimina account. La cancellazione è immediata e irreversibile, e non conserviamo copie di backup. I log tecnici restano per il tempo previsto dal fornitore di hosting.",
      "Puoi scaricare tutti i tuoi dati in qualunque momento da Impostazioni › Account › Scarica i miei dati.",
    ],
  },
  {
    id: "diritti",
    title: "7. I tuoi diritti",
    paragraphs: [
      `Hai diritto di accesso, rettifica (anche correggendo gli scontrini nell'app), cancellazione, portabilità, limitazione e opposizione, e di revocare il consenso: scrivi a ${EMAIL}. Puoi anche presentare reclamo al Garante per la protezione dei dati personali (garanteprivacy.it).`,
    ],
  },
  {
    id: "minori",
    title: "8. Minori",
    paragraphs: [
      "Pitock è riservato ai maggiorenni. Non raccogliamo consapevolmente dati di minori.",
    ],
  },
  {
    id: "cookie",
    title: "9. Cookie",
    paragraphs: [
      "Solo cookie tecnici di sessione, necessari per l'accesso. Nessun cookie di profilazione o di analisi.",
    ],
  },
  {
    id: "modifiche",
    title: "10. Modifiche",
    paragraphs: [
      "Possiamo aggiornare questa informativa. Le modifiche compaiono in questa pagina con la nuova data; se cambiano in modo rilevante i dati trattati, te lo segnaliamo nell'app.",
    ],
  },
  {
    id: "contatti",
    title: "11. Contatti",
    paragraphs: [
      `Per domande su questa informativa o per segnalare un problema di sicurezza: ${OWNER}, ${EMAIL}.`,
    ],
  },
];

const privacyEn: Section[] = [
  {
    id: "privacy-en",
    title: "Privacy Policy",
    paragraphs: [
      "Last updated: December 9, 2026. The Italian version above prevails in case of differences.",
      `Pitock ("we", "the app") collects the user's receipts and bank account transactions, extracts their data with an artificial intelligence model and shows where the money goes. The data controller is ${OWNER} (a natural person). This policy explains what data we collect, how we use it and the choices you have.`,
    ],
  },
  {
    id: "data-en",
    title: "1. Data We Collect",
    paragraphs: [
      "Only the data needed to run the app:",
      "Account: email address and password, managed by Supabase Auth. The password is never stored in plain text.",
      "Receipts: the photos and PDFs you upload, the extracted data (merchant, date, amounts, products, categories), receipts entered by hand and your corrections. Tax codes, people's names and card numbers are not extracted.",
      "Accounts: the names of the accounts you add and the statements you upload (CSV, Excel, PDF, Markdown), with date, amount, description and counterparty of each transaction. Pitock never connects to your bank and never asks for bank credentials.",
      "Chat: the questions you ask about your spending and the answers.",
      "API keys: if you use your own AI provider key, we store it encrypted and only ever show its last 4 characters.",
      "AI log: for each model call, the operation, model, tokens, estimated cost and outcome.",
      "Technical data: server logs (IP address, request, time) for security and troubleshooting.",
      "Pharmacy or similar receipts may reveal health data (GDPR Art. 9): we process it only with the explicit consent you give at sign-up.",
      "We do not collect advertising identifiers, location or contacts. The Android app uses the camera only when you photograph a receipt.",
    ],
  },
  {
    id: "use-en",
    title: "2. How We Use Your Data",
    paragraphs: [
      "AI processing: receipt images and PDFs, PDF statements, transaction descriptions (to assign category and merchant) and chat questions are sent to an AI model. With the included quota (Pitock AI) they go through OpenRouter, which forwards them to the model's provider (for example Anthropic, OpenAI or Google). With your own key they go to the provider you chose (Anthropic, OpenAI or OpenRouter), under its terms. Results may contain errors and can be edited.",
      "Storage: data and files are kept in a Supabase PostgreSQL database and storage, isolated per user with Row-Level Security.",
      "Statistics: dashboard, forecasts and tips are computed from your data, for you only.",
      "Email: service emails only (address confirmation, password reset), sent through Supabase. No marketing emails.",
      "Legal bases: performance of the contract to provide the service (Art. 6(1)(b)); explicit consent for health data (Art. 9(2)(a)), which you can withdraw at any time by writing to us or deleting your account; legal obligations and our legitimate interest in keeping the service secure (Art. 6(1)(c) and 6(1)(f)).",
    ],
  },
  {
    id: "providers-en",
    title: "3. Third-Party Services",
    paragraphs: [
      "We rely on these providers, which process data on our behalf (data processors):",
      "Supabase: database, files and authentication, in the European Union where available.",
      "Vercel: hosting of the website and the API; the API runs in the European Union (Frankfurt).",
      "Inngest: background processing; it receives only technical identifiers, never receipt content.",
      "OpenRouter and the AI providers listed above: reading receipts and statements, chat answers. Data retention and use for training depend on the provider serving the model: see their policies.",
      "Google Play: distribution of the Android app.",
      "Some providers are based in the United States: transfers rely on the EU-US Data Privacy Framework or the European Commission's standard contractual clauses. Each provider processes data under its own privacy policy.",
    ],
  },
  {
    id: "never-en",
    title: "4. What We Never Do",
    paragraphs: [
      "We never use your data for advertising or profiling.",
      "We never sell your personal data.",
      "We use no tracking tools and no analytics cookies.",
      "We never use your data to train AI models.",
    ],
  },
  {
    id: "security-en",
    title: "5. Data Security",
    paragraphs: [
      "All data is transmitted over HTTPS. Database access is enforced by Row-Level Security policies: each user can only access their own data. Files are private and open only through short-lived signed links. API keys are encrypted with AES-256-GCM. In the Android app the session is kept in the phone's secure storage.",
    ],
  },
  {
    id: "retention-en",
    title: "6. Data Retention & Deletion",
    paragraphs: [
      "We keep your data while your account is active. You can delete your account and all associated data, files included, at any time from Settings › Account › Delete account. Deletion is immediate and irreversible, and we keep no backup copies. Technical logs are kept for the period set by the hosting provider.",
      "You can download all your data at any time from Settings › Account › Download my data.",
    ],
  },
  {
    id: "rights-en",
    title: "7. Your Rights",
    paragraphs: [
      `You have the right to access, rectify (also by editing receipts in the app), erase, port, restrict and object, and to withdraw consent: write to ${EMAIL}. You can also lodge a complaint with the Italian Data Protection Authority (garanteprivacy.it).`,
    ],
  },
  {
    id: "children-en",
    title: "8. Children",
    paragraphs: ["Pitock is for adults only. We do not knowingly collect data from minors."],
  },
  {
    id: "cookies-en",
    title: "9. Cookies",
    paragraphs: [
      "Only technical session cookies, needed to sign in. No profiling or analytics cookies.",
    ],
  },
  {
    id: "changes-en",
    title: "10. Changes to This Policy",
    paragraphs: [
      "We may update this policy. Changes appear on this page with a new date; if the data we process changes materially, we tell you in the app.",
    ],
  },
  {
    id: "contact-en",
    title: "11. Contact",
    paragraphs: [
      `For questions about this policy or to report a security issue: ${OWNER}, ${EMAIL}.`,
    ],
  },
];

const terms: Section[] = [
  {
    id: "note",
    title: "Note legali",
    paragraphs: [`Titolare del servizio e del trattamento: ${OWNER}. Contatti: ${EMAIL}.`],
  },
  {
    id: "termini",
    title: "Termini di servizio",
    paragraphs: [
      "Pitock raccoglie gli scontrini e gli estratti conto caricati dall'utente, ne estrae i dati con un modello di IA e mostra statistiche, previsioni e consigli di risparmio. Stime e consigli sono indicativi, basati solo sui dati caricati, e non sono consulenza finanziaria.",
      "Il servizio è riservato a maggiorenni. L'utente carica solo scontrini ed estratti conto propri o di cui ha titolo e custodisce le proprie credenziali. Usando una propria chiave API accetta i termini del relativo provider e ne sostiene i costi.",
      "Il servizio è al momento gratuito. Eventuali piani a pagamento saranno indicati in questa pagina prima della loro attivazione.",
      `Restano salvi i diritti del consumatore previsti dal Codice del Consumo (D.Lgs. 206/2005), compresa la garanzia di conformità dei servizi digitali. Legge italiana; foro del consumatore. Reclami: ${EMAIL}.`,
      "Il nome e il logo Pitock sono segni distintivi del titolare e non sono coperti dalla licenza del codice sorgente.",
    ],
  },
];

function Sections({ sections }: { sections: Section[] }) {
  return sections.map(({ id, title, paragraphs }) => (
    <section key={id} id={id} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </section>
  ));
}

export default function LegalPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-6">
      <p className="text-muted-foreground text-sm">
        Versione {LEGAL_VERSION} · <a href="#privacy-en">English version</a>
      </p>
      <Sections sections={terms} />
      <Sections sections={privacyIt} />
      <div lang="en" className="flex flex-col gap-8 border-t pt-8">
        <Sections sections={privacyEn} />
      </div>
    </main>
  );
}
