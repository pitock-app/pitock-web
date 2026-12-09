# i18n and design

## UI strings (`src/lib/i18n/it.ts`)

The authenticated app is Italian only. Every user-visible string lives in one `as const`
object exported as `it`, grouped by area:

`app`, `nav`, `settingsNav`, `theme`, `pages` (titles and descriptions per route), `auth`,
`onboarding`, `settings`, `categories`, `avoidability`, `paymentMethods`, `aiProviders`,
`periods`, `receiptStatuses`, `receiptSources`, `receipts`, `receipt`, `capture`,
`manualEntry`, `apiErrors`, `dashboard`, `reconciliation`, `chat`, `states`.

Conventions:

- Components alias the slice they need: `const t = it.capture.camera;`.
- Strings that depend on values are functions, e.g.
  `imported: (name, imported, duplicates) => …`, with Italian plurals handled inline.
- Labels for contract enums (`categories`, `receiptStatuses`, `paymentMethods`, …) are keyed by
  the enum value, so a new enum value in the contract needs a new label here.
- `apiErrors` is keyed by backend error code and is the source of the `ApiErrorCode` type
  (see [API client → Errors](api-client.md#errors-errorsts)).
- Zod schemas take their error messages from `it` (`auth.errors`, `manualEntry.errors`), so
  validation messages are localized too.
- The root layout sets `<html lang="it">`; page titles use the template `%s · Pitock`.

There is no runtime locale switch for the app; centralising strings in `it.ts` keeps a future
translation to one file.

### Formatting (`src/lib/format.ts`, `src/lib/period.ts`)

Amounts, dates and numbers are formatted with `Intl` in Italian. Dates are interpreted in the
`Europe/Rome` time zone (for example `toRomeDateInput`, `romeLocalInputToIso`), and amounts typed
by the user are parsed with `parseItalianNumber` (comma as decimal separator). `period.ts`
resolves the period presets (`all`, `this-month`, `last-month`, `last-12-months`, `this-year`,
`custom`) into date ranges.

## Landing copy (IT/EN)

The public landing page is the only bilingual part of the app. Its strings are in
`src/features/landing/copy.ts`, not in `it.ts`:

- `itCopy` defines the shape; `LandingCopy = typeof itCopy`; `enCopy: LandingCopy` must match it.
- `landingCopy: Record<"it" | "en", LandingCopy>` is consumed by `LandingPage` and by
  `generateMetadata` in `src/app/page.tsx`.
- Language resolution is described in [Pages and features → Landing](pages-and-features.md#landing-srcfeatureslanding).
- The landing wrapper sets `lang` on its root element so screen readers use the right language.

When editing the landing, change both objects; TypeScript reports missing keys in `enCopy`.

## Theme tokens (`src/app/globals.css`)

Tailwind CSS 4 with `@theme inline`, `tw-animate-css` and the shadcn base styles. Colours are CSS
custom properties defined on `:root` (light) and `.dark`, and exposed to Tailwind as
`--color-*` utilities (`bg-brand`, `text-muted-foreground`, …).

| Token group                                                                                                                        | Purpose                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `border`, `input`, `ring`, `destructive` | shadcn/ui base palette (slate ink on light background; inverted in dark)       |
| `brand`, `brand-foreground`                                                                                                        | Amber accent for primary actions (e.g. the Add nav item, primary photo action) |
| `sidebar-*`                                                                                                                        | Sidebar surfaces                                                               |
| `chart-1…5`                                                                                                                        | shadcn chart palette                                                           |
| `series-1…6`                                                                                                                       | Categorical series for stores and categories; fixed order, no green or red     |
| `avoid-essenziale`, `avoid-utile`, `avoid-superfluo`                                                                               | Ordinal orange ramp for avoidability levels                                    |
| `saving`, `increase`                                                                                                               | Green for savings, red for price increases                                     |
| `radius` (+ `radius-sm…4xl`)                                                                                                       | Corner radii derived from one base value                                       |

Chart code never hard-codes colours: `src/features/dashboard/lib/colors.ts` exposes
`SERIES` (`var(--series-n)`), `NEUTRAL`, `SAVING`, `INCREASE`, a fixed colour per main category
and per-store colours assigned from the unfiltered ranking (the top 6 stores get a colour, the
others are neutral, and a store keeps its colour when filters change).

`globals.css` also contains component-layer styles for dashboard surfaces and animations and
for the landing page (`.land*` classes), each with a `prefers-reduced-motion: reduce` override.

## Dark mode

- `next-themes` `ThemeProvider` in `src/app/providers.tsx` with `attribute="class"`,
  `defaultTheme="system"`, `enableSystem` and `disableTransitionOnChange`. The CSP nonce is passed
  to it so its inline script is allowed.
- Tailwind's `dark:` variant is redefined as `@custom-variant dark (&:is(.dark *))`.
- `ThemeToggle` switches between light and dark based on `resolvedTheme`. The choice is stored
  by next-themes in `localStorage` under `theme`.
- The viewport `themeColor` follows `prefers-color-scheme` (`#f8fafc` light, `#0f172a` dark).
- Toasts (`sonner`) follow the resolved theme.

## Accessibility

What the code does, and how it is checked:

- **Skip links** to `#main` in the app shell and on the landing page.
- **Labels and roles**: icons are `aria-hidden`; icon-only buttons have `aria-label`; form fields
  are wired with ids, `aria-invalid` and `aria-describedby`; errors use `role="alert"`; loading
  skeletons use `role="status"` with screen-reader text; the chat log is
  `role="log" aria-live="polite"`.
- **Touch targets**: interactive controls generally use `min-h-11` / `h-11` (44 px).
- **Charts**: every dashboard chart card has a data-table alternative (`ChartCard`, `DataTable`).
- **Drag and drop**: dashboard cards can be reordered with keyboard sensors and Italian
  screen-reader announcements (dnd-kit).
- **Colour**: categorical series avoid green and red, which are reserved for savings and
  increases.
- **Motion**: animations are disabled under `prefers-reduced-motion: reduce`.
- **Toasts**: the Sonner container and close buttons get Italian ARIA labels.
- **Automated checks**: Playwright runs axe-core (WCAG 2.0/2.1 A and AA) on the pages in both
  themes, and `pnpm lighthouse` requires an accessibility score of at least 90 on `/add` and
  `/dashboard` (mobile and desktop). See [Testing](testing.md).
