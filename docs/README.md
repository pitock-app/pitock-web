# pitock-web developer documentation

Developer documentation for `pitock-web`, the Next.js 16 (App Router) frontend of Pitock.
The [project README](../README.md) covers the product overview, quick start, scripts and the
full definition of every dashboard metric; these pages go one level deeper into how the code
is organised and how its parts fit together.

| Page                                        | What it covers                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Architecture](architecture.md)             | Folder layout (`app/` → `features/` → `lib/`), route groups, `src/proxy.ts` (auth and CSP nonce) |
| [Pages and features](pages-and-features.md) | Every route and feature module: landing, auth, onboarding, capture, receipts, dashboard, chat, … |
| [API client](api-client.md)                 | OpenAPI type generation, `openapi-fetch` client, auth header, 401 handling, query keys, errors   |
| [Mock mode](mock-mode.md)                   | MSW handlers, mock session and storage, running without a backend, simulated failures            |
| [i18n and design](i18n-and-design.md)       | Italian UI strings, bilingual landing copy, theme tokens, dark mode, accessibility               |
| [Configuration](configuration.md)           | Environment variables validated in `src/lib/env.ts`, build-time guards                           |
| [Testing](testing.md)                       | Vitest unit and component tests, Playwright e2e, axe-core, Lighthouse, CI pipeline               |
| [Deployment](deployment.md)                 | Vercel, security headers and CSP, web app manifest, share target worker                          |

## Conventions used in the code

- Code comments, UI strings and test names are in Italian; identifiers are in English.
- The frontend holds no secrets: every environment variable is `NEXT_PUBLIC_*`.
- All backend calls go through one typed client (`src/lib/api/client.ts`); the browser talks
  to Supabase only for Auth and signed Storage uploads.
