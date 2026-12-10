import type { Metadata } from "next";
import { LEGAL_UPDATED_AT, LEGAL_VERSION } from "@/lib/legal";

export const metadata: Metadata = { title: "Cookie policy" };

const EMAIL = "michelecocca.mc@gmail.com";
const SUPA = "Pitock (prima parte, con la libreria Supabase)";

const rows: string[][] = [
  [
    "sb-<ref>-auth-token (e parti .0, .1)",
    SUPA,
    "Tecnico",
    "Mantiene la sessione di accesso",
    "400 giorni; si cancella all'uscita (logout). Secure, SameSite=Lax",
  ],
  [
    "sb-<ref>-auth-token-code-verifier",
    SUPA,
    "Tecnico",
    "Sicurezza (PKCE) della conferma email",
    "Si cancella dopo lo scambio del codice",
  ],
  [
    "localStorage: theme",
    "Pitock (prima parte)",
    "Tecnico",
    "Ricorda il tema scelto; scritto solo se scegli un tema",
    "Finché non lo cancelli dal browser",
  ],
  [
    "localStorage: pitock.dashboard.layout.v1",
    "Pitock (prima parte)",
    "Tecnico",
    "Ricorda l'ordine delle card della dashboard",
    "Finché non lo cancelli dal browser",
  ],
];

export default function CookiePage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Cookie policy</h1>
      <p className="text-muted-foreground text-sm">
        Ultimo aggiornamento: {LEGAL_UPDATED_AT} · versione {LEGAL_VERSION}
      </p>
      <section id="cookie" className="flex flex-col gap-3">
        <p>
          Titolare: Michele Cocca; dati completi e contatti nell&apos;
          <a href="/legal#privacy" className="underline underline-offset-4">
            informativa privacy
          </a>
          .
        </p>
        <p>
          I cookie sono piccoli file che il sito salva nel browser; l&apos;archiviazione locale
          (localStorage) fa lo stesso senza essere inviata al server a ogni richiesta. Pitock usa
          solo strumenti tecnici, necessari al servizio che chiedi o a una tua scelta.
        </p>
        <p>
          Non usiamo cookie di analisi, di profilazione o di terze parti. Per questo, secondo
          l&apos;art. 122 del Codice Privacy e le Linee guida del Garante del 10 giugno 2021, non
          serve il consenso e non mostriamo alcun banner. Il service worker e la cache locale non
          sono usati.
        </p>
      </section>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              {["Nome", "Fornitore", "Categoria", "Finalità", "Durata"].map((h) => (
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
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Come cancellarli</h2>
        <p>
          Esci dall&apos;account per eliminare il cookie di sessione. Dalle impostazioni del
          browser puoi cancellare cookie e dati del sito (per localStorage, la voce «Dati dei
          siti»). Se li cancelli dovrai accedere di nuovo e il tema e l&apos;ordine delle card
          torneranno predefiniti. L&apos;app Android conserva la sessione nell&apos;archivio sicuro
          del telefono e non usa cookie.
        </p>
        <p>Domande: {EMAIL}.</p>
      </section>
      <section lang="en" className="flex flex-col gap-3 border-t pt-6">
        <h2 className="text-xl font-semibold">Cookies (English summary)</h2>
        <p>
          Pitock uses only technical cookies and local storage (listed above): the session cookie
          (400 days, deleted on logout), the PKCE code verifier, and two local settings (theme,
          dashboard card order). No analytics, profiling or third-party cookies, so no banner is
          needed (Art. 122 Italian Privacy Code; Garante guidelines of 10 June 2021). Clear them
          from your browser settings.
        </p>
      </section>
    </main>
  );
}
