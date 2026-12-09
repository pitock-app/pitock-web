# Testing

| Layer               | Tool                                  | Location                 | Command                                            |
| ------------------- | ------------------------------------- | ------------------------ | -------------------------------------------------- |
| Unit                | Vitest (jsdom)                        | `tests/unit/`            | `pnpm test`                                        |
| Components          | Vitest + Testing Library + MSW (node) | `tests/components/`      | `pnpm test`                                        |
| End-to-end          | Playwright                            | `tests/e2e/`             | `pnpm e2e`                                         |
| Accessibility (e2e) | `@axe-core/playwright`                | `tests/e2e/a11y.spec.ts` | `pnpm e2e`                                         |
| Accessibility score | Lighthouse                            | `scripts/lighthouse.mjs` | `pnpm lighthouse`                                  |
| Static checks       | ESLint, Prettier, `tsc --noEmit`      | –                        | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` |

Test names and assertions on UI text are in Italian, matching the interface.

## Vitest

`vitest.config.mts`:

- `environment: "jsdom"`, `globals: true`, `css: false`;
- path aliases from `tsconfig.json` (`@/…`);
- includes `tests/unit/**/*.test.{ts,tsx}` and `tests/components/**/*.test.{ts,tsx}`;
- setup file `tests/setup.ts`: registers `@testing-library/jest-dom` matchers, runs `cleanup()`
  after each test and replaces `next/image` with a plain `<img>`.

```bash
pnpm test           # run once
pnpm test:watch     # watch mode
pnpm test tests/unit/upload-pipeline.test.ts   # one file
```

### Helpers

- `tests/helpers/msw-server.ts` – `setupMswServer()` starts `msw/node` with the **same handlers
  as the app** (`src/mocks/handlers.ts`), with `onUnhandledFrame: "error"`, and resets handlers
  and the mock database (`resetMockDb()`) after each test. Use it in any test that reaches the API.
  Override a single response with `server.use(http.get(…, () => errorResponse(…)))`.
- `tests/helpers/render.tsx` – `renderWithQuery(ui)` renders inside a fresh `QueryClient` with
  retries disabled and returns the client too.
- Mock auth tokens for direct API calls: `createMockAccessToken(email)` from
  `@/lib/auth/mock-session`.
- `mockTiming` (from `@/mocks`) can shorten the simulated processing delay.

### What is covered

Unit tests target pure modules, for example:

- dashboard metrics: `dashboard-*.test.ts` (dataset, products, forecast, insights, avoidability,
  bank facts, period, layout, dataset pagination);
- capture: `prepare-file`, `sha256`, `validate-files`, `upload-pipeline`, `upload-queue-store`,
  `queue-messages`, `queue-review`, `capture-api`;
- API and auth: `api-client` (token, refresh and 401 flow), `api-errors`, `auth-routes`
  (protected paths, `safeRedirectPath`), `auth-schema`, `supabase-auth`, `mock-auth`;
- infrastructure: `csp`, `env`, `format`, `period`, `navigation`, `nav-items`, `file-url`;
- mocks: `mock-receipts`, `mock-settings`, `mock-stats`, `mock-reconciliation`, `parse-csv`, and
  `mock-backend-parity` (mock behaviour that must match the real backend).

Component tests render feature views against MSW: login, account info, AI settings, app shell,
camera capture, chat panel, dashboard, error state, extraction form, file dropzone, manual entry,
receipt detail, receipts list, upload queue item, usage, user menu.

## Playwright

`playwright.config.ts`:

- `testDir: ./tests/e2e`, fully parallel;
- two projects: `desktop` (Desktop Chrome) and `mobile` (Pixel 7);
- `trace: "on-first-retry"`; on CI: `forbidOnly`, 2 retries, GitHub reporter;
- without `E2E_BASE_URL` it starts its own server:
  `pnpm build && pnpm start --port ${E2E_PORT:-3100}` with `NEXT_PUBLIC_API_MOCKING=true`
  (reusing an already running server outside CI, 240 s timeout).

```bash
pnpm exec playwright install chromium   # first run
pnpm e2e                                # local mock build
E2E_BASE_URL=https://… E2E_EMAIL=… E2E_PASSWORD=… pnpm e2e   # against a deployment
```

`tests/e2e/helpers.ts` provides `login(page, path)` (goes through `/login?next=…`; any
credentials work in mock mode, defaults can be overridden with `E2E_EMAIL` / `E2E_PASSWORD`),
`visibleUserEmail(page)` and `openSettings(page, item)`.

| Spec                 | Covers                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.spec.ts`       | Redirect to `/login`, validation, return to the requested page, logout, registration → onboarding                                           |
| `add.spec.ts`        | Multi-file upload to "ready", duplicates, rejected files, extraction error, photo tab, manual entry, queue reset on logout                  |
| `receipts.spec.ts`   | Edit total, re-extract with another model, missing key, URL filters, cursor pagination, delete, manual receipts, empty and not-found states |
| `dashboard.spec.ts`  | Values match the API response, period and filters in the URL, empty state                                                                   |
| `settings.spec.ts`   | Invalid key not saved, only the last 4 characters in the DOM, model change, usage page, account deletion, onboarding                        |
| `shell.spec.ts`      | Navigation, settings via account menu, dark mode toggle, not-found inside the shell                                                         |
| `navigation.spec.ts` | Back button on a directly opened receipt                                                                                                    |
| `journey.spec.ts`    | Full journey: add, correct, list, dashboard, settings, delete                                                                               |
| `csp.spec.ts`        | CSP header with nonce, every `<script>` carries it, nonce changes per request, no CSP console errors                                        |
| `public.spec.ts`     | Manifest content, manifest/Apple icon/theme-color links, security headers                                                                   |
| `a11y.spec.ts`       | axe-core in light and dark theme                                                                                                            |

Specs that depend on seeded data or on mock-only triggers (for example `a11y.spec.ts` and
`csp.spec.ts`) call `test.skip` when `E2E_BASE_URL` is set.

### Accessibility with axe-core

`a11y.spec.ts` runs `AxeBuilder` with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
excluding the Sonner toaster, on login and register, dashboard, receipts list and detail, the
three tabs of `/add`, the three settings pages, onboarding and the not-found page. Each page is checked in the light and in the dark
theme (set through `emulateMedia` and the `theme` key in `localStorage`). Any violation fails
the test with a summary of the offending nodes.

## Lighthouse

`pnpm lighthouse` (`scripts/lighthouse.mjs`) measures the **accessibility** category of `/add`
and `/dashboard`, in both mobile and desktop form factors, and fails if any score is below 90.
Failing binary audits are printed.

- Without `LIGHTHOUSE_BASE_URL` it runs `next start` on port `LIGHTHOUSE_PORT` (default 3200) on
  the existing build, which must be a mock build:
  `NEXT_PUBLIC_API_MOCKING=true pnpm build && pnpm lighthouse`. It signs in by setting the
  `pitock-mock-session` cookie.
- With `LIGHTHOUSE_BASE_URL` it audits a running deployment; pass the session cookies in
  `LIGHTHOUSE_COOKIE`.
- It uses the Chromium installed by Playwright and fails if a page is redirected (missing session).

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests, with
`NEXT_PUBLIC_API_MOCKING=true`, Node 24 and pnpm.

```mermaid
flowchart LR
  subgraph check
    A[pnpm install --frozen-lockfile] --> B["pnpm api:types +<br/>git diff --exit-code"]
    B --> C[lint] --> D[format:check] --> E[typecheck] --> F[test] --> G[build]
  end
  subgraph e2e
    H[playwright install chromium] --> I[pnpm e2e] --> J[pnpm lighthouse]
  end
  check --> e2e
```

- The `check` job fails if the committed `schema.d.ts` / `enums.ts` do not match
  `openapi/openapi.json`.
- The `e2e` job reuses the mock build produced by Playwright's web server for Lighthouse, and
  uploads `playwright-report/` as an artifact on failure (kept 7 days).

## Before pushing

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test
```

Run `pnpm e2e` as well when you touch routing, the proxy, auth, the upload flow or the mocks.
