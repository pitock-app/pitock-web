# Architecture

## Layers

The code is organised in three layers. Dependencies point downwards only.

```mermaid
flowchart TD
  app["src/app<br/>routes, layouts, error boundaries"] --> features["src/features/*<br/>one folder per feature"]
  app --> components["src/components<br/>layout shell, shadcn/ui primitives, form helpers"]
  features --> components
  features --> lib["src/lib<br/>api, auth, storage, env, i18n, format, period, navigation"]
  components --> lib
  lib -. mock mode only .-> mocks["src/mocks<br/>MSW handlers + in-memory DB"]
```

| Folder            | Responsibility                                                                                                                                                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`        | App Router tree. Pages are thin: they set `metadata`, render a `PageHeader` and mount a feature view. No data fetching here (except reading `searchParams` / headers).                                                                  |
| `src/features/`   | `auth`, `capture`, `chat`, `dashboard`, `landing`, `manual-entry`, `receipts`, `reconciliation`, `settings`. Each exposes its public API through an `index.ts`.                                                                         |
| `src/components/` | `layout/` (AppShell, Sidebar, BottomNav, PageHeader, EmptyState, ErrorState, ThemeToggle, Logo, nav items), `ui/` (shadcn/ui on Base UI), `form/` (`Field`).                                                                            |
| `src/lib/`        | Cross-cutting code: `api/` (typed client, errors, query keys, generated schema and enums), `auth/`, `storage/`, `supabase/`, `env.ts`, `csp.ts`, `i18n/it.ts`, `format.ts`, `period.ts`, `navigation.ts`, `routes.ts`, `extraction.ts`. |
| `src/mocks/`      | MSW handlers and the in-memory database used in mock mode and in tests. See [Mock mode](mock-mode.md).                                                                                                                                  |
| `src/proxy.ts`    | Next.js 16 Proxy (the successor of `middleware.ts`): session refresh, route protection and CSP.                                                                                                                                         |

Inside a feature folder the usual split is:

- `*.tsx` components at the top level;
- `hooks/` – TanStack Query hooks (`useQuery` / `useMutation`) that call the API client;
- `lib/` – pure functions (parsing, metrics, formatting) that are unit-tested without React;
- `store/` – Zustand stores, only where local cross-page state is needed (upload queue, chat).

Features import each other only through their `index.ts` (for example the dashboard chart
helpers are reused by `chat`, and `useMe` from `auth` is used by `settings`).

## State management

| Kind of state                    | Tool                                          | Where                                                           |
| -------------------------------- | --------------------------------------------- | --------------------------------------------------------------- |
| Server data                      | TanStack Query                                | `features/*/hooks/`, keys in `src/lib/api/query-keys.ts`        |
| Upload queue                     | Zustand (in memory, no persistence)           | `features/capture/store/upload-queue.store.ts`                  |
| Chat conversation                | Zustand (in memory, lost on reload)           | `features/chat/store.ts`                                        |
| Filters, drill-downs, expansions | URL query string                              | `src/lib/navigation.ts`, `useDashboardFilters`, receipt filters |
| Dashboard card layout            | `localStorage` (`pitock.dashboard.layout.v1`) | `features/dashboard/lib/layout.ts`                              |
| Forms                            | React Hook Form + Zod                         | `auth.schema.ts`, `manual-entry.schema.ts`, …                   |

The `QueryClient` is created in `src/app/providers.tsx` with `staleTime: 30_000` and a retry
policy that retries at most twice, and only for network errors (`status === 0`) and 5xx
responses. 4xx errors are never retried.

### URL state helpers (`src/lib/navigation.ts`)

- `useUrlParam(name)` – stores a view state (open chart level, selected product) in a query
  parameter. `open` pushes a history entry (so the system Back button closes it), `set`
  replaces in place, `close` goes back if the previous entry is the same page without the
  parameter, otherwise replaces.
- `useUrlExpanded(id)` – "show all" lists, stored together in the comma-separated `more` param.
- `useBack(fallback)` – a Back button that returns to the previous in-app page, or navigates
  to `fallback` when the page was opened directly (uses the browser Navigation API when present,
  `history.length` otherwise).

## Routing

```
src/app/
├─ layout.tsx            root layout: <html lang="it">, metadata, viewport, Providers (reads x-nonce)
├─ providers.tsx         QueryClientProvider, next-themes ThemeProvider, sonner Toaster
├─ page.tsx              "/" public bilingual landing page
├─ (auth)/               centred layout with the logo
│  ├─ login/page.tsx
│  └─ register/page.tsx
├─ (app)/                authenticated area wrapped in AppShell (+ UserMenu, ChatLauncher)
│  ├─ add/  dashboard/  receipts/  receipts/[id]/  reconciliation/
│  └─ settings/  (layout with SettingsNav; index redirects to /settings/ai)
│     ├─ ai/  usage/  account/
├─ onboarding/page.tsx   post-signup choice, outside the app shell
├─ legal/page.tsx        terms and privacy (public)
├─ auth/callback/route.ts  Supabase email confirmation (code → session)
├─ error.tsx  global-error.tsx  not-found.tsx
```

`(auth)` and `(app)` are route groups: they only select a layout and do not appear in the URL.
`(app)` also has its own `error.tsx`, `loading.tsx` and `not-found.tsx`, so errors inside the
app keep the navigation visible.

Pages that depend on the query string (`/dashboard`, `/receipts`) wrap their client view in
`<Suspense>` with a skeleton fallback. `/receipts/[id]` validates the `id` with `z.uuid()` and
calls `notFound()` otherwise, so a value like `..` can never change the API path.

## `src/proxy.ts`

In Next.js 16 the `middleware` file convention is renamed to `proxy` and runs on the Node.js
runtime (see `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`).
The proxy does three things on every matched request.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as proxy.ts
  participant S as Supabase Auth
  participant L as Root layout
  B->>P: GET /receipts
  P->>P: createNonce(), contentSecurityPolicy(nonce)
  P->>P: set request headers x-nonce + content-security-policy
  alt mock mode
    P->>P: read pitock-mock-session cookie
  else Supabase
    P->>S: getClaims() (verifies the JWT, refreshes cookies)
  end
  alt not authenticated and protected path
    P-->>B: 307 /login?next=/receipts (Cache-Control: private, no-store)
  else authenticated and guest-only path
    P-->>B: redirect /dashboard
  else
    P->>L: render (layout reads x-nonce)
    L-->>B: HTML + Content-Security-Policy header
  end
```

### 1. Session

- **Supabase** (`src/lib/supabase/middleware.ts`): creates a server client bound to the request
  cookies, calls `supabase.auth.getClaims()` (which verifies the JWT; `getSession()` is not
  trusted on the server) and copies any refreshed cookies onto the response. If the Supabase
  variables are empty the user is treated as unauthenticated.
- **Mock mode**: the user is authenticated when the `pitock-mock-session` cookie contains a
  syntactically valid email (`src/lib/auth/mock-session.ts`).

### 2. Route protection (`src/lib/auth/routes.ts`)

| Path                       | Class      | Behaviour                                              |
| -------------------------- | ---------- | ------------------------------------------------------ |
| `/`, `/login`, `/register` | guest-only | Authenticated users are redirected to `/dashboard`     |
| `/auth/callback`, `/legal` | public     | Always reachable                                       |
| everything else            | protected  | Unauthenticated users go to `/login?next=<path+query>` |

Redirects copy the cookies of the session response (so a refreshed session is not lost) and
are sent with `Cache-Control: private, no-store`.

`safeRedirectPath(next)` is used by the login form and by `/auth/callback`. It accepts only
internal paths: the value must start with `/`, must resolve to the same origin when parsed as a
URL, and must not be a guest-only page; anything else falls back to `/dashboard`.

### 3. Content Security Policy

`createNonce()` returns a base64-encoded random UUID; `contentSecurityPolicy(nonce, isDev)` in
`src/lib/csp.ts` builds the policy. The proxy sets it both on the request (Next.js reads the
nonce from the request CSP and applies it to its own scripts) and on the response. The root
layout reads `x-nonce` with `headers()` and passes it to next-themes for its inline script.
Because of this every page is rendered dynamically. Directives are listed in
[Deployment → Security headers](deployment.md#security-headers-and-csp).

### Matcher

The proxy runs on everything except `_next/static`, `_next/image`, `favicon.ico`, `icons/`,
`manifest.webmanifest`, `mockServiceWorker.js` and files ending in
`.png|.svg|.jpg|.jpeg|.webp|.ico`.

## Authentication abstraction

`src/lib/auth/types.ts` defines an `AuthProvider` interface (`getSession`, `getAccessToken`,
`refreshSession`, `signIn`, `signUp`, `signOut`, `onSessionChange`). `getAuthProvider()` returns
a singleton: the mock provider when mock mode is on, otherwise the Supabase provider
(`@supabase/ssr` browser client, session stored in cookies). Supabase errors are mapped to app
codes (`invalid_credentials`, `email_not_confirmed`, `user_exists`, `weak_password`,
`rate_limited`, `not_configured`, `unknown`) by `mapSupabaseAuthError`.

The same pattern is used for file uploads: `getStorageUploader()` in `src/lib/storage/` returns
either the Supabase Storage uploader (bucket `receipts`, `uploadToSignedUrl`) or a mock uploader.

The Supabase clients are used **only** for Auth and Storage uploads. All data goes through
`pitock-api`.
