"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { footerCopy, type FooterLang } from "./footer-copy";
import { Logo } from "./Logo";
import { AndroidIcon, AppleIcon, PLAY_STORE_URL } from "./store-icons";

const linkClass =
  "hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md px-1 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none";

/**
 * Footer comune: solo link, nessun dato personale (titolare e contatti stanno in /legal).
 * Montato nel layout radice; la landing, che conosce la lingua, lo monta da sé con `lang`
 * (il footer del layout sulla "/" non si disegna, così resta uno solo per pagina).
 */
export function SiteFooter({ lang }: { lang?: FooterLang }) {
  const pathname = usePathname();
  if (!lang && pathname === "/") return null;
  const t = footerCopy[lang ?? "it"];

  return (
    <footer
      lang={lang}
      // Nell'area riservata, su mobile, lascia libero lo spazio sotto la bottom nav fissa.
      className="text-muted-foreground border-t text-sm [body:has([data-bottom-nav])_&]:max-md:pb-[calc(4rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4">
        <div className="flex items-center gap-x-3">
          {/* Chi ha una sessione viene portato dal proxy alla dashboard, la sua home. Senza
              prefetch: con quel redirect Next lo ripete all'infinito. */}
          <Link
            href={lang ? `/?lang=${lang}` : "/"}
            aria-label="Pitock"
            prefetch={false}
            className={linkClass}
          >
            <Logo size={24} />
          </Link>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.android}
            title={t.android}
            className={`${linkClass} min-w-11 justify-center`}
          >
            <AndroidIcon className="size-5" />
          </a>
          <button
            type="button"
            disabled
            aria-label="App Store: Soon"
            className="inline-flex min-h-11 cursor-not-allowed items-center gap-1.5"
          >
            <AppleIcon className="size-5 opacity-60" />
            <span className="rounded-full border px-1.5 text-[10px] font-semibold">Soon</span>
          </button>
        </div>
        <nav aria-label={t.label}>
          <ul className="flex flex-wrap items-center gap-x-4">
            <li>
              <Link href="/legal#privacy" className={linkClass}>
                {t.privacy}
              </Link>
            </li>
            <li>
              <Link href="/cookie" className={linkClass}>
                {t.cookie}
              </Link>
            </li>
            <li>
              <Link href="/legal#termini" className={linkClass}>
                {t.terms}
              </Link>
            </li>
            <li>© {new Date().getFullYear()} Pitock</li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
