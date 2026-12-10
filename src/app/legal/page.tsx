import type { Metadata } from "next";
import { LEGAL_UPDATED_AT, LEGAL_VERSION } from "@/lib/legal";

export const metadata: Metadata = { title: "Termini e privacy" };

const OWNER = "Michele Cocca, Via Millefonti 26, 10128 Torino, Italia";
const EMAIL = "michelecocca.mc@gmail.com";
const GARANTE = "https://www.garanteprivacy.it";

type Table = { head: string[]; rows: string[][] };
type Section = { id: string; title: string; paragraphs: string[]; table?: Table };

const dateIt = new Date(`${LEGAL_UPDATED_AT}T12:00:00Z`).toLocaleDateString("it-IT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dateEn = new Date(`${LEGAL_UPDATED_AT}T12:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const privacyIt: Section[] = [
  {
    id: "privacy",
    title: "Informativa privacy",
    paragraphs: [
      `Ultimo aggiornamento: ${dateIt} (versione ${LEGAL_VERSION}).`,
      `Pitock raccoglie scontrini ed estratti conto caricati dall'utente, li fa leggere a un modello di intelligenza artificiale (IA) e mostra statistiche, previsioni, consigli e una chat sulle spese. Questa informativa (artt. 12-14 GDPR) spiega quali dati trattiamo, perché, per quanto tempo, con chi li condividiamo e come esercitare i tuoi diritti.`,
      `Titolare del trattamento: ${OWNER} (persona fisica). Email: ${EMAIL}. Non c'è una PEC.`,
      "Responsabile della protezione dei dati (DPO): non designato, perché non ricorrono i presupposti dell'art. 37 GDPR. Per qualsiasi questione sui dati scrivi al titolare.",
    ],
  },
  {
    id: "dati",
    title: "1. Quali dati raccogliamo e quando",
    paragraphs: [
      "Registrazione (sito e app Android): email e password (gestite da Supabase Auth; la password non è salvata in chiaro), dichiarazione di avere almeno 18 anni, accettazione dei termini e consenso al trattamento dei dati sanitari, con data e versione del testo accettato. Ti inviamo una sola email di servizio: la conferma dell'indirizzo, senza strumenti di tracciamento.",
      "Accesso: email e password; il fornitore dell'autenticazione tratta anche l'indirizzo IP per eseguire la richiesta.",
      "Scontrini caricati: la foto o il PDF originale, i dati letti dall'IA (esercente, partita IVA, data, importi, prodotti, categorie) e le tue correzioni. I campi estratti non comprendono codici fiscali, nomi di persone o numeri di carta, ma il file originale che inviamo al provider IA può contenerli perché compaiono sul documento.",
      "Inserimento manuale: i dati che scrivi (esercente, partita IVA, importi, note).",
      "Estratti conto e classificazione: il nome dei conti che crei, il file caricato (CSV, Excel, PDF, Markdown) e, per ogni movimento, data, importo, descrizione e controparte. Per la classificazione inviamo al provider IA le descrizioni dei movimenti, dopo aver oscurato IBAN e numeri lunghi (12 cifre o più). Pitock non si collega alla banca e non chiede credenziali bancarie.",
      "Chat: le tue domande e i dati di spesa necessari alla risposta sono inviati al provider IA. La conversazione non è salvata nel nostro database.",
      "Impostazioni IA e chiave API: la scelta del provider e del modello e, se usi una tua chiave, la chiave stessa, salvata cifrata; nell'app se ne mostrano solo gli ultimi 4 caratteri.",
      "Registro dell'uso dell'IA: per ogni chiamata, operazione, modello, token, costo stimato ed esito (senza il contenuto).",
      "Esportazione e cancellazione: da Impostazioni › Account puoi scaricare i tuoi dati e cancellare l'account. L'esportazione («Scarica i miei dati») contiene scontrini e righe prodotto con i dati estratti (identificativo, data, esercente, totale, categoria, valutazione di evitabilità, fonte; per le righe: descrizione, quantità, prezzi, categoria, marca, formato). Per gli altri dati (per esempio estratti conto, impostazioni, registro IA) scrivi a " +
        EMAIL +
        ".",
      "Dati tecnici: i log dell'applicazione non contengono l'indirizzo IP. L'IP compare nei log di piattaforma di Vercel e Supabase, che li usano per erogare il servizio e per sicurezza. Durata: periodi brevi stabiliti dai fornitori, attualmente circa 1 ora per Vercel e fino a 7 giorni per Supabase.",
      "Non raccogliamo identificativi pubblicitari, posizione o contatti. L'app Android usa la fotocamera solo quando fotografi uno scontrino.",
    ],
  },
  {
    id: "finalita",
    title: "2. Finalità, basi giuridiche e conservazione",
    paragraphs: [
      "Gli scontrini di farmacia e simili possono rivelare dati sulla salute (art. 9 GDPR). Il trattamento di questi dati si basa sul tuo consenso esplicito, dato alla registrazione.",
    ],
    table: {
      head: ["Finalità", "Dati", "Base giuridica", "Conservazione"],
      rows: [
        [
          "Creare l'account e farti accedere",
          "Email, password, IP (log del fornitore)",
          "Contratto, art. 6.1.b",
          "Fino alla cancellazione dell'account",
        ],
        [
          "Leggere scontrini ed estratti, categorizzare, calcolare statistiche, previsioni e consigli, rispondere alla chat",
          "File caricati, dati estratti, movimenti, domande della chat, impostazioni",
          "Contratto, art. 6.1.b",
          "Fino alla cancellazione dell'account (la chat non è salvata)",
        ],
        [
          "Trattare eventuali dati sanitari presenti nei documenti",
          "Dati sulla salute eventualmente presenti negli scontrini",
          "Consenso esplicito, art. 9.2.a",
          "Fino alla cancellazione dell'account o alla revoca del consenso",
        ],
        [
          "Provare il consenso e l'accettazione dei termini",
          "Versione, data, età dichiarata; registro `user_consents`",
          "Legittimo interesse a poter dimostrare il consenso (art. 6.1.f; art. 7.1 GDPR)",
          "Fino alla cancellazione dell'account",
        ],
        [
          "Sicurezza del servizio, prevenzione degli abusi (limiti di richieste), correzione degli errori",
          "Log tecnici, contatori di rate limit, registro IA",
          "Legittimo interesse alla sicurezza e al buon funzionamento, art. 6.1.f: senza questi dati non potremmo proteggere il servizio e i tuoi dati",
          "Contatori: cancellati dal job giornaliero dopo un'ora dalla scadenza. Log dei fornitori: circa 1 ora (Vercel), fino a 7 giorni (Supabase)",
        ],
        [
          "Obblighi di legge",
          "—",
          "Art. 6.1.c: oggi non abbiamo obblighi di legge che richiedano la conservazione di questi dati",
          "—",
        ],
        [
          "Pulizia degli upload abbandonati",
          "File e righe di upload mai completati",
          "Contratto e sicurezza, art. 6.1.b e 6.1.f",
          "Cancellati dal job giornaliero dopo un'ora",
        ],
      ],
    },
  },
  {
    id: "uso",
    title: "3. Come usiamo l'IA e le elaborazioni automatiche",
    paragraphs: [
      "Con la quota inclusa (\"Pitock AI\") immagini, PDF, descrizioni dei movimenti e domande della chat vengono inviati ad Anthropic (modello Claude Haiku 4.5). Il provider e il modello possono cambiare: in quel caso aggiorniamo questa informativa. Con una tua chiave (BYOK) vanno direttamente al provider che scegli (Anthropic, OpenAI o OpenRouter), che li tratta secondo i propri termini. Quando la richiesta passa da OpenRouter, Pitock chiede di instradarla solo verso provider che non conservano i dati per l'addestramento (opzione data_collection: \"deny\").",
      "Non usiamo i tuoi dati per addestrare modelli. Anthropic, OpenAI e Google, secondo i loro termini commerciali per l'uso via API, non usano i dati inviati via API per addestrare i modelli; tramite OpenRouter Pitock esclude i provider che lo fanno. Con la tua chiave valgono i termini del provider che hai scelto.",
      "Categorizzazione, previsioni, statistiche e consigli di risparmio sono elaborazioni automatiche calcolate dai tuoi dati e mostrate solo a te: non sono decisioni basate unicamente su un trattamento automatizzato che producano effetti giuridici o incidano in modo analogo su di te (art. 22 GDPR). Non facciamo pubblicità né costruiamo profili per altri scopi. I risultati possono contenere errori e puoi correggerli.",
      "Dati di terzi: scontrini ed estratti conto possono contenere nomi di persone o controparti di bonifici. Li riceviamo da te, che sei la fonte (art. 14 GDPR), e li trattiamo solo per darti il servizio. Carica solo documenti tuoi o di cui hai titolo.",
    ],
  },
  {
    id: "destinatari",
    title: "4. Destinatari e trasferimenti fuori dallo SEE",
    paragraphs: [
      "Non vendiamo i dati. Li comunichiamo solo ai fornitori seguenti, che trattano i dati per nostro conto come responsabili del trattamento (art. 28 GDPR), salvo dove indicato.",
      `Per ottenere copia delle garanzie di trasferimento (artt. 44-46 GDPR) scrivi a ${EMAIL}.`,
    ],
    table: {
      head: ["Fornitore", "Ruolo e dati", "Sede e garanzia"],
      rows: [
        [
          "Supabase",
          "Database, archivio dei file, autenticazione, invio delle email di conferma (SMTP predefinito)",
          "Progetto nell'UE (Francoforte, eu-central-1). Clausole contrattuali tipo (SCC) per eventuali trasferimenti. Backup: copie gestite da Supabase, conservate fino a 7 giorni e poi sovrascritte",
        ],
        [
          "Vercel",
          "Hosting del sito e dell'API (funzioni API a Francoforte), log di piattaforma con IP",
          "USA; EU-US Data Privacy Framework",
        ],
        [
          "Inngest",
          "Elaborazioni in background; riceve solo identificativi tecnici (id utente, id scontrino, provider, modello), non il contenuto dei documenti",
          "USA; [[TODO: garanzia di trasferimento Inngest (SCC o DPF) da confermare]]",
        ],
        [
          "Anthropic (quota inclusa, modello Claude Haiku 4.5)",
          "Lettura dei documenti e risposte della chat",
          "USA/Irlanda: Anthropic SCC (Anthropic Ireland per lo SEE)",
        ],
        [
          "OpenRouter (provider che Pitock può usare)",
          "Instrada file, descrizioni e domande al provider del modello, escludendo i provider che conservano i dati per l'addestramento (data_collection: \"deny\")",
          "USA; SCC nel DPA di OpenRouter",
        ],
        [
          "Provider scelto con la tua chiave (BYOK): Anthropic, OpenAI o OpenRouter",
          "Lettura dei documenti e risposte della chat: lo scegli tu e li tratta secondo i propri termini, non come nostro responsabile",
          "Come sopra",
        ],
      ],
    },
  },
  {
    id: "conferimento",
    title: "5. Conferimento obbligatorio e consenso sanitario",
    paragraphs: [
      "Email e password, dichiarazione di età, accettazione dei termini e consenso al trattamento dei dati sanitari sono obbligatori per registrarsi: se rifiuti, non puoi creare l'account né usare il servizio.",
      `Puoi revocare il consenso sanitario in ogni momento cancellando l'account da Impostazioni › Account, oppure scrivendo a ${EMAIL}. La revoca non pregiudica la liceità del trattamento fatto prima (art. 7.3 GDPR).`,
    ],
  },
  {
    id: "diritti",
    title: "6. I tuoi diritti e come esercitarli",
    paragraphs: [
      "Hai diritto di accesso, rettifica, cancellazione, limitazione, portabilità e opposizione (artt. 15-22 GDPR) e di revocare il consenso.",
      `In pratica: correggi i tuoi scontrini e le categorie nell'app; elimina l'account (e con esso tutti i dati) da Impostazioni › Account; scarica i dati da "Scarica i miei dati"; per tutto il resto scrivi a ${EMAIL}.`,
      "Rispondiamo entro un mese dalla richiesta; il termine si può prorogare di due mesi se la richiesta è complessa o numerosa, e te lo comunichiamo (art. 12.3 GDPR). L'esercizio dei diritti è gratuito.",
    ],
  },
  {
    id: "reclamo",
    title: "7. Reclamo",
    paragraphs: [
      "Puoi presentare reclamo al Garante per la protezione dei dati personali.",
    ],
  },
  {
    id: "conservazione",
    title: "8. Cancellazione dell'account",
    paragraphs: [
      "Conserviamo tutti i dati fino alla cancellazione dell'account. La cancellazione dall'applicazione è immediata: elimina dati, file, registro dei consensi e registro IA. Copie di backup e log dei fornitori restano per il tempo previsto da loro: backup fino a 7 giorni (i dati cancellati possono restarvi fino a quella scadenza, poi vengono sovrascritti), log circa 1 ora (Vercel) e fino a 7 giorni (Supabase).",
    ],
  },
  {
    id: "sicurezza",
    title: "9. Sicurezza",
    paragraphs: [
      "Applichiamo misure ragionevoli rispetto ai rischi: connessioni HTTPS; accesso al database limitato da regole Row-Level Security, così che ogni utente acceda ai propri dati; file privati, apribili solo con link firmati che durano 10 minuti (2 minuti per i link di caricamento); chiavi API cifrate; nell'app Android la sessione è nell'archivio sicuro del telefono. Nessun sistema è sicuro al 100%: se ci accorgiamo di una violazione che ti riguarda, ti avvisiamo come previsto dagli artt. 33-34 GDPR.",
    ],
  },
  {
    id: "minori",
    title: "10. Minori",
    paragraphs: [
      "Pitock è riservato a chi ha almeno 18 anni, come dichiari alla registrazione. Non raccogliamo consapevolmente dati di minori.",
    ],
  },
  {
    id: "cookie",
    title: "11. Cookie e archiviazione locale",
    paragraphs: [
      "Usiamo solo cookie e archiviazione locale tecnici (sessione, tema, ordine delle card), senza analisi né tracciamento: per questo non c'è un banner. Dettagli nella cookie policy: /cookie.",
    ],
  },
  {
    id: "modifiche",
    title: "12. Modifiche",
    paragraphs: [
      "Possiamo aggiornare questa informativa. Le modifiche compaiono in questa pagina con nuova data e versione; se cambiano in modo rilevante i dati trattati, te lo segnaliamo nell'app.",
    ],
  },
  {
    id: "contatti",
    title: "13. Contatti",
    paragraphs: [`Domande o richieste: ${OWNER}, ${EMAIL}.`],
  },
];

const privacyEn: Section[] = [
  {
    id: "privacy-en",
    title: "Privacy Policy",
    paragraphs: [
      `Last updated: ${dateEn} (version ${LEGAL_VERSION}). This is a summary translation: the Italian version above prevails. The Terms of Service are available in Italian only.`,
      `Controller: ${OWNER} (natural person), email ${EMAIL}. No DPO has been appointed because the conditions of Art. 37 GDPR are not met.`,
    ],
  },
  {
    id: "data-en",
    title: "1. Data We Collect",
    paragraphs: [
      "Sign-up (web and Android): email, password, declaration of being at least 18, acceptance of the terms and consent to health data processing, with date and version. Login: email and password. Receipts: the uploaded photo or PDF, the data read by AI (merchant, VAT number, date, amounts, items, categories) and your corrections; the extracted fields do not include tax codes, people's names or card numbers, but the original file sent to the AI provider may contain them. Manual entry: what you type. Statements: account names, the uploaded file and, for each transaction, date, amount, description and counterparty; descriptions are sent to the AI provider after IBANs and long numbers are masked. Chat: your questions and the spending data needed to answer are sent to the AI provider; the conversation is not stored in our database. AI settings and API key: provider, model and, if you use your own key, the key stored encrypted (only its last 4 characters are shown). AI usage log: operation, model, tokens, estimated cost, outcome. Export and deletion: Settings › Account; the export contains receipts and line items with extracted data, other data on request by email.",
      "Technical logs: our application logs contain no IP address. The IP appears in the platform logs of Vercel and Supabase. Retention: short periods set by the providers, currently about 1 hour for Vercel and up to 7 days for Supabase.",
    ],
  },
  {
    id: "use-en",
    title: "2. Purposes, Legal Bases and Retention",
    paragraphs: [
      "Providing the service (account, reading receipts and statements, statistics, forecasts, tips, chat): contract, Art. 6(1)(b). Health data possibly present in documents: explicit consent, Art. 9(2)(a). Proof of consent, service security and abuse prevention: legitimate interest, Art. 6(1)(f). We have no legal obligation requiring retention (Art. 6(1)(c) not relied on).",
      "Retention: all your data until you delete your account (deletion from the app is immediate). Abandoned uploads and rate-limit counters are removed by a daily job. Backups: copies managed by Supabase are kept for up to 7 days and then overwritten; deleted data may remain in them until then. Provider logs: technical logs of infrastructure providers, which may contain the IP address, are kept for short periods set by the providers, currently about 1 hour for Vercel and up to 7 days for Supabase.",
      "AI: with the included quota (Pitock AI) data is sent to Anthropic (Claude Haiku 4.5 model). The provider and model may change: if so, we update this notice. With your own key (BYOK) it goes to the provider you choose, under its terms. When a request goes through OpenRouter, Pitock asks for it to be routed only to providers that do not retain data for training (data_collection: \"deny\" option). We do not use your data to train models. Anthropic, OpenAI and Google, under their commercial API terms, do not use data sent via API to train models; through OpenRouter Pitock excludes providers that do. With your own key, the terms of the provider you chose apply. Categorisation, forecasts and tips are automated processing for your own use; there is no decision based solely on automated processing producing legal effects (Art. 22). Third-party data (names, counterparties) comes from you (Art. 14).",
    ],
  },
  {
    id: "providers-en",
    title: "3. Recipients and Transfers",
    paragraphs: [
      "Processors (Art. 28, DPA signed): Supabase (database, files, authentication, confirmation emails; EU project, Frankfurt, eu-central-1; SCC for any transfer); Vercel (hosting; API in Frankfurt; EU-US Data Privacy Framework); Inngest (USA; technical identifiers only; [[TODO: garanzia di trasferimento Inngest (SCC o DPF) da confermare]]); Anthropic (included quota, Claude Haiku 4.5; USA/Ireland, SCC); OpenRouter (USA; SCC; a provider Pitock may use, with training providers excluded). With BYOK the provider you choose processes data under its own terms. For a copy of the safeguards (Arts. 44-46) write to " +
        EMAIL +
        ".",
    ],
  },
  {
    id: "rights-en",
    title: "4. Your Rights, Mandatory Data, Children",
    paragraphs: [
      `Providing the sign-up data and the health-data consent is mandatory: without it you cannot register. You can withdraw consent by deleting the account or writing to ${EMAIL}; withdrawal does not affect earlier processing (Art. 7(3)).`,
      `You have the rights of Arts. 15-22 GDPR. Self-service: edit receipts, delete the account, download your data; otherwise write to ${EMAIL}. We reply within one month (extendable by two months if necessary), free of charge. You may lodge a complaint with the Italian Data Protection Authority.`,
      "Pitock is for people aged 18 or over. We use only technical cookies and local storage, so there is no cookie banner: see /cookie. Security: HTTPS, Row-Level Security, private files with signed links valid 10 minutes, encrypted API keys. We may update this policy; changes appear here with a new date and version.",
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
      "Il servizio è riservato a chi ha almeno 18 anni. L'utente carica solo scontrini ed estratti conto propri o di cui ha titolo e custodisce le proprie credenziali. Usando una propria chiave API accetta i termini del relativo provider e ne sostiene i costi.",
      "Il servizio è al momento gratuito, senza pubblicità. Eventuali piani a pagamento saranno indicati in questa pagina prima della loro attivazione.",
      `Restano salvi i diritti del consumatore previsti dal Codice del Consumo (D.Lgs. 206/2005), compresa la garanzia di conformità dei servizi digitali. Legge italiana; foro del consumatore. Reclami: ${EMAIL}.`,
      "Il nome e il logo Pitock sono segni distintivi del titolare e non sono coperti dalla licenza del codice sorgente.",
    ],
  },
];

function DataTable({ head, rows }: Table) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="border-b px-2 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="align-top">
              {row.map((cell) => (
                <td key={cell} className="border-b px-2 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Sections({ sections }: { sections: Section[] }) {
  return sections.map(({ id, title, paragraphs, table }) => (
    <section key={id} id={id} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {id === "reclamo" && (
        <p>
          <a
            href={GARANTE}
            rel="noopener noreferrer"
            target="_blank"
            className="underline underline-offset-4"
          >
            {GARANTE}
          </a>
        </p>
      )}
      {id === "cookie" && (
        <p>
          <a href="/cookie" className="underline underline-offset-4">
            Cookie policy
          </a>
        </p>
      )}
      {table && <DataTable {...table} />}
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
