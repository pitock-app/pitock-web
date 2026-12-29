import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Camera,
  KeyRound,
  Landmark,
  type LucideIcon,
  MessageCircle,
  Scale,
  ScanText,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { Logo, SiteFooter } from "@/components/layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { landingCopy, type LandingLang } from "./copy";

const featureIcons: Record<string, LucideIcon> = {
  chart: BarChart3,
  tag: Tag,
  scale: Scale,
  chat: MessageCircle,
  bank: Landmark,
  key: KeyRound,
};
const stepIcons = [Camera, ScanText, Sparkles];

const ctaPrimary = cn(
  buttonVariants(),
  "land-cta bg-brand text-brand-foreground hover:bg-brand/90 h-12 rounded-full px-6 text-base",
);
const ctaSecondary = cn(
  buttonVariants({ variant: "outline" }),
  "h-12 rounded-full px-6 text-base backdrop-blur",
);

function Eyebrow({ children }: { children: string }) {
  return <p className="text-brand text-sm font-semibold tracking-[0.18em] uppercase">{children}</p>;
}

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=app.pitock";

/** App Android sul Play Store; quella iOS è solo annunciata. */
function StoreButtons({ t }: { t: { android: string; ios: string; soon: string } }) {
  return (
    <div className="flex flex-wrap gap-3">
      <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={ctaSecondary}>
        <svg viewBox="0 0 24 24" fill="#3ddc84" aria-hidden className="size-6">
          <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24c-2.86-1.21-6.08-1.21-8.94 0L5.65 5.67c-.19-.29-.58-.38-.87-.2-.28.18-.37.54-.22.83L6.4 9.48C3.3 11.25 1.28 14.44 1 18h22c-.28-3.56-2.3-6.75-5.4-8.52zM7 15.25c-.69 0-1.25-.56-1.25-1.25S6.31 12.75 7 12.75 8.25 13.31 8.25 14 7.69 15.25 7 15.25zm10 0c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25z" />
        </svg>
        {t.android}
      </a>
      <button type="button" disabled className={cn(ctaSecondary, "relative disabled:opacity-100")}>
        <span className="text-muted-foreground inline-flex items-center gap-1.5">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-6">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
          </svg>
          {t.ios}
        </span>{" "}
        <span className="bg-primary text-primary-foreground absolute -top-2.5 right-3 rounded-full px-2 py-0.5 text-xs font-semibold">
          {t.soon}
        </span>
      </button>
    </div>
  );
}

export function LandingPage({ lang }: { lang: LandingLang }) {
  const t = landingCopy[lang];
  const other: LandingLang = lang === "it" ? "en" : "it";

  return (
    <div lang={lang} className="land relative overflow-x-clip">
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only z-50 rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.nav.skip}
      </a>

      <header className="bg-background/70 sticky top-0 z-40 border-b border-transparent backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link href={`/?lang=${lang}`} aria-label="Pitock">
            <Logo size={32} />
          </Link>
          <nav aria-label={t.nav.features} className="hidden flex-1 gap-6 text-sm md:flex">
            {(
              [
                ["#how", t.nav.how],
                ["#features", t.nav.features],
                ["#privacy", t.nav.privacy],
                ["#faq", t.nav.faq],
                ["/whitepaper/index.html", t.nav.whitepaper],
              ] as const
            ).map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <a
              href="/whitepaper/index.html"
              className="text-muted-foreground hover:text-foreground px-1 text-xs font-semibold md:hidden"
            >
              {t.nav.whitepaper}
            </a>
            <Link
              href={`/?lang=${other}`}
              hrefLang={other}
              aria-label={`${t.nav.language}: ${other === "it" ? "Italiano" : "English"}`}
              className="text-muted-foreground hover:text-foreground rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide uppercase"
            >
              {other}
            </Link>
            <Link href="/login" className={cn(buttonVariants(), "h-10 rounded-full px-5")}>
              {t.nav.login}
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative">
          <div className="land-aurora" aria-hidden />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-16 pb-24 md:pt-24 lg:grid-cols-[1.1fr_1fr]">
            <div className="land-rise flex flex-col items-start gap-7">
              <span className="bg-card/70 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm backdrop-blur">
                <span className="bg-brand size-2 rounded-full" aria-hidden />
                {t.hero.eyebrow}
              </span>
              <h1 className="text-5xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
                {t.hero.title[0]}
                <br />
                <span className="land-gradient-text">{t.hero.title[1]}</span>
              </h1>
              <p className="text-muted-foreground max-w-xl text-lg text-pretty sm:text-xl">
                {t.hero.subtitle}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className={ctaPrimary}>
                  {t.hero.primary}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
                <Link href="/register" className={ctaSecondary}>
                  {t.hero.secondary}
                </Link>
              </div>
              <StoreButtons t={t.hero.stores} />
              <p className="text-muted-foreground text-sm">{t.hero.note}</p>
            </div>
            <HeroVisual t={t} />
          </div>
        </section>

        {/* Come funziona */}
        <section id="how" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="land-reveal mb-14 flex flex-col gap-3">
              <Eyebrow>{t.how.eyebrow}</Eyebrow>
              <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                {t.how.title}
              </h2>
            </div>
            <ol className="grid gap-6 md:grid-cols-3">
              {t.how.steps.map((step, i) => {
                const Icon = stepIcons[i];
                return (
                  <li
                    key={step.title}
                    className="land-reveal bg-card relative flex flex-col gap-4 overflow-hidden rounded-3xl border p-7"
                  >
                    <span
                      className="text-brand/15 absolute -top-4 right-4 text-8xl font-black"
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <span className="dash-section-icon flex size-12 items-center justify-center rounded-2xl">
                      <Icon aria-hidden className="size-6" />
                    </span>
                    <h3 className="text-xl font-semibold">{step.title}</h3>
                    <p className="text-muted-foreground">{step.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Funzioni */}
        <section id="features" className="bg-card/50 scroll-mt-20 border-y py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="land-reveal mb-14 flex flex-col gap-3">
              <Eyebrow>{t.features.eyebrow}</Eyebrow>
              <h2 className="max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                {t.features.title}
              </h2>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {t.features.items.map((f, i) => {
                const Icon = featureIcons[f.icon];
                return (
                  <li
                    key={f.title}
                    className="land-reveal land-card bg-card flex flex-col gap-4 rounded-3xl border p-7"
                  >
                    <span className="dash-section-icon flex size-11 items-center justify-center rounded-xl">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <h3 className="text-xl font-semibold">{f.title}</h3>
                    <p className="text-muted-foreground">{f.text}</p>
                    {i === 0 && <MiniBars />}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Chat */}
        <section className="py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
            <div className="land-reveal flex flex-col gap-4">
              <Eyebrow>{t.chat.eyebrow}</Eyebrow>
              <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                {t.chat.title}
              </h2>
              <p className="text-muted-foreground text-lg">{t.chat.text}</p>
            </div>
            <div className="land-reveal dash-hero flex flex-col gap-4 rounded-3xl border p-6 sm:p-8">
              <p className="bg-primary text-primary-foreground ml-auto max-w-[85%] rounded-2xl rounded-br-sm px-4 py-3">
                {t.chat.question}
              </p>
              <div className="bg-background/80 max-w-[90%] rounded-2xl rounded-bl-sm border px-4 py-3">
                <p>{t.chat.answer}</p>
                <div className="mt-4 flex flex-col gap-2" aria-hidden>
                  <span className="dash-bar bg-brand h-3 w-full origin-left rounded-full" />
                  <span className="dash-bar h-3 w-[27%] origin-left rounded-full bg-[var(--series-1)]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section
          id="privacy"
          className="bg-primary text-primary-foreground scroll-mt-20 py-24 dark:bg-[#020617] dark:text-[#f1f5f9]"
        >
          <div className="mx-auto max-w-6xl px-5">
            <div className="land-reveal mb-14 flex flex-col gap-3">
              <Eyebrow>{t.privacy.eyebrow}</Eyebrow>
              <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                {t.privacy.title}
              </h2>
            </div>
            <ul className="grid gap-5 md:grid-cols-3">
              {t.privacy.items.map((p) => (
                <li
                  key={p.title}
                  className="land-reveal flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 p-7"
                >
                  <ShieldCheck aria-hidden className="text-brand size-7" />
                  <h3 className="text-xl font-semibold">{p.title}</h3>
                  <p className="opacity-75">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-3xl px-5">
            <div className="land-reveal mb-10 flex flex-col gap-3">
              <Eyebrow>{t.faq.eyebrow}</Eyebrow>
              <h2 className="text-4xl font-bold tracking-tight">{t.faq.title}</h2>
            </div>
            <div className="divide-y border-y">
              {t.faq.items.map(([q, a]) => (
                <details key={q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                    {q}
                    <span
                      className="text-brand text-2xl transition-transform group-open:rotate-45"
                      aria-hidden
                    >
                      +
                    </span>
                  </summary>
                  <p className="text-muted-foreground mt-3">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA finale */}
        <section className="px-5 pb-24">
          <div className="land-reveal dash-hero mx-auto flex max-w-6xl flex-col items-center gap-6 rounded-[2.5rem] border px-6 py-20 text-center">
            <Logo withName={false} size={56} />
            <h2 className="max-w-3xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              {t.cta.title}
            </h2>
            <p className="text-muted-foreground text-lg">{t.cta.text}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/login" className={ctaPrimary}>
                {t.hero.primary}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
              <Link href="/register" className={ctaSecondary}>
                {t.hero.secondary}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter lang={lang} />
    </div>
  );
}

/** Scontrino che viene "letto" e card di dashboard: solo decorazione. */
function HeroVisual({ t }: { t: (typeof landingCopy)["it"] }) {
  return (
    <div className="relative mx-auto h-[460px] w-full max-w-md" aria-hidden>
      <div className="land-receipt land-float absolute top-0 left-0 w-64 rotate-[-6deg] bg-white px-5 pt-6 pb-8 font-mono text-[13px] text-slate-800 shadow-2xl">
        <p className="text-center font-bold tracking-wide uppercase">{t.mock.store}</p>
        <p className="mb-4 text-center text-[11px] text-slate-500">09/12/2026 · 18:42</p>
        <ul className="flex flex-col gap-1.5">
          {t.mock.items.map(([name, price]) => (
            <li key={name} className="flex justify-between gap-3">
              <span>{name}</span>
              <span>{price}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex justify-between border-t border-dashed border-slate-300 pt-3 font-bold">
          <span>{t.mock.total}</span>
          <span>€ {t.mock.totalValue}</span>
        </p>
        <span className="land-scan" />
      </div>

      <span className="bg-primary text-primary-foreground land-float-slow absolute top-40 left-44 z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-lg">
        <Sparkles className="text-brand size-3.5" />
        {t.mock.reading}
      </span>

      <div className="dash-hero land-float-slow absolute right-0 bottom-0 w-72 rounded-3xl border p-5">
        <p className="text-muted-foreground text-sm">{t.mock.month}</p>
        <p className="dash-hero-total text-4xl font-extrabold tracking-tight">
          {t.mock.monthValue}
        </p>
        <p className="mt-1 text-sm font-medium text-[var(--saving)]">{t.mock.saved}</p>
        <MiniBars />
        <div className="mt-4 flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">{t.mock.avoidable}</span>
          <span className="flex h-2 flex-1 overflow-hidden rounded-full">
            <span className="w-[62%] bg-[var(--avoid-essenziale)]" />
            <span className="w-[26%] bg-[var(--avoid-utile)]" />
            <span className="w-[12%] bg-[var(--avoid-superfluo)]" />
          </span>
        </div>
      </div>
    </div>
  );
}

const barHeights = [38, 62, 45, 80, 54, 92, 70];

function MiniBars() {
  return (
    <div className="mt-4 flex h-20 items-end gap-2" aria-hidden>
      {barHeights.map((h, i) => (
        <span
          key={i}
          className={cn(
            "dash-bar flex-1 rounded-t-md",
            i === barHeights.length - 2 ? "bg-brand" : "bg-foreground/15",
          )}
          style={{ height: `${h}%`, animationDelay: `${i * 70}ms` }}
        />
      ))}
    </div>
  );
}
