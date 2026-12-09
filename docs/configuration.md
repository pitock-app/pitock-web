# Configuration

## Environment variables

All runtime configuration is public: every variable is `NEXT_PUBLIC_*`, is inlined into the
browser bundle at build time and must never contain a secret. `src/lib/env.ts` reads each
variable explicitly (Next.js only inlines static `process.env.NAME` accesses) and validates them
with Zod. Empty strings are treated as unset, so defaults apply.

| Variable                        | Type / validation                                  | Default                 | Meaning                                                                                                                                  |
| ------------------------------- | -------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`           | URL                                                | `http://localhost:8787` | Base URL of `pitock-api`. Also added to CSP `connect-src`.                                                                               |
| `NEXT_PUBLIC_SUPABASE_URL`      | URL or empty                                       | `""`                    | Supabase project URL (Auth and signed Storage uploads). Added to CSP `img-src`, `connect-src` (plus its `ws(s)` origin) and `frame-src`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | string                                             | `""`                    | Supabase anon / publishable key.                                                                                                         |
| `NEXT_PUBLIC_API_MOCKING`       | `"true"` / `"false"` → boolean                     | `false`                 | Enables [mock mode](mock-mode.md).                                                                                                       |
| `NEXT_PUBLIC_VERCEL_ENV`        | `production` / `preview` / `development`, optional | –                       | Vercel system variable; not set by hand. `production` forces mock mode off.                                                              |

An invalid value throws at startup with the message `Variabili d'ambiente non valide: …` listing
each failing variable. `parseEnv` is exported and unit-tested (`tests/unit/env.test.ts`).

`.env.example` lists the variables; copy it to `.env.local` for development. Never commit
`.env` or `.env.local`.

### Behaviour with missing Supabase settings

If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is empty (and mock mode is off):

- the proxy treats every request as unauthenticated, so protected pages redirect to `/login`;
- the browser auth provider returns no session, and sign-in/sign-up fail with the
  `not_configured` auth error;
- uploads fail with `STORAGE_NOT_CONFIGURED`.

## Build-time guard

`next.config.ts` imports `env` and fails the build when mock mode would reach production:

```ts
const isProductionBuild =
  env.NEXT_PUBLIC_VERCEL_ENV === "production" || process.env.VERCEL_ENV === "production";
if (isProductionBuild && env.NEXT_PUBLIC_API_MOCKING) throw new Error(/* … */);
```

`VERCEL_ENV` (not `NEXT_PUBLIC_`) is read only here, in the config, so it does not end up in the
bundle. At runtime `isMockMode` also checks `NEXT_PUBLIC_VERCEL_ENV`.

## Other configuration files

| File                                        | Purpose                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `next.config.ts`                            | Mock guard and static security headers (see [Deployment](deployment.md)) |
| `src/proxy.ts`                              | Auth redirects and per-request CSP                                       |
| `tsconfig.json`                             | TypeScript (strict), `@/*` path alias to `src/*`                         |
| `components.json`                           | shadcn/ui generator settings                                             |
| `postcss.config.mjs`                        | Tailwind CSS 4 PostCSS plugin                                            |
| `eslint.config.mjs`                         | ESLint 9 flat config (`eslint-config-next`, `eslint-config-prettier`)    |
| `.prettierrc.json`                          | Prettier, with `prettier-plugin-tailwindcss`                             |
| `vitest.config.mts`, `playwright.config.ts` | Test runners (see [Testing](testing.md))                                 |
| `package.json` → `msw.workerDirectory`      | Where `mockServiceWorker.js` is generated (`public/`)                    |
| `package.json` → `packageManager`           | pnpm version pinned for Corepack and CI                                  |

## Test and tooling variables

These are read only by test tooling, never by the app:

| Variable                    | Used by           | Meaning                                                                     |
| --------------------------- | ----------------- | --------------------------------------------------------------------------- |
| `E2E_BASE_URL`              | Playwright        | Run e2e against an already running deployment instead of a local mock build |
| `E2E_PORT`                  | Playwright        | Port of the local server (default `3100`)                                   |
| `E2E_EMAIL`, `E2E_PASSWORD` | Playwright        | Credentials for a real backend (mock mode accepts anything)                 |
| `LIGHTHOUSE_BASE_URL`       | `pnpm lighthouse` | Audit an already running deployment                                         |
| `LIGHTHOUSE_COOKIE`         | `pnpm lighthouse` | Session cookies (`name=value; name=value`) for that deployment              |
| `LIGHTHOUSE_PORT`           | `pnpm lighthouse` | Port of the local `next start` (default `3200`)                             |
| `CI`                        | Playwright        | Enables `forbidOnly`, 2 retries and the GitHub reporter                     |
