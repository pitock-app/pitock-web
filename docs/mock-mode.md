# Mock mode

Mock mode runs the whole app in the browser without `pitock-api` or Supabase. It is used for
local development, for the Playwright suite and for the Lighthouse script.

```bash
NEXT_PUBLIC_API_MOCKING=true pnpm dev
```

Then open `/login` and sign in with any email and password.

## When it is active

`isMockMode` (`src/lib/env.ts`) is:

```ts
env.NEXT_PUBLIC_API_MOCKING && env.NEXT_PUBLIC_VERCEL_ENV !== "production";
```

In addition `next.config.ts` throws at build time when `NEXT_PUBLIC_API_MOCKING=true` and the
build is a production build (`NEXT_PUBLIC_VERCEL_ENV` or `VERCEL_ENV` equal to `production`).
See [Configuration](configuration.md).

## What gets replaced

| Real implementation                             | Mock implementation                                         | Switch                              |
| ----------------------------------------------- | ----------------------------------------------------------- | ----------------------------------- |
| `pitock-api` over HTTP                          | MSW service worker with `src/mocks/handlers.ts`             | `ensureMocking()` in the API client |
| Supabase Auth (`supabase-auth.ts`)              | `mock-auth.ts`: cookie-based fake session                   | `getAuthProvider()`                 |
| Supabase session check in `proxy.ts`            | `pitock-mock-session` cookie check                          | `useMockSession` in `proxy.ts`      |
| Supabase Storage upload (`supabase-storage.ts`) | `mock-storage.ts`: timed fake progress, file kept in memory | `getStorageUploader()`              |

### MSW worker

`ensureMocking()` (`src/lib/api/mocking.ts`) is awaited before every API request. In mock mode,
on the first call, it dynamically imports `src/mocks/browser.ts` (`setupWorker(...handlers)`) and
starts it with `onUnhandledFrame: "bypass"` and `quiet: true`. Outside mock mode MSW is never
loaded. The worker script is `public/mockServiceWorker.js` (declared in `package.json` →
`msw.workerDirectory`); the proxy matcher excludes it.

Handlers are registered on `*/v1/...`, so they match whatever `NEXT_PUBLIC_API_URL` is.

### Mock session

`src/lib/auth/mock-session.ts` is shared by the browser provider, the proxy and the handlers.

- Cookie `pitock-mock-session` = URL-encoded email, `Path=/`, `SameSite=Lax`, 7-day max age.
- Access token = `mock.` + base64url(email). Handlers read the email from the
  `Authorization: Bearer` header; a missing or malformed token returns `401 UNAUTHORIZED`.
- User id is the fixed `00000000-0000-4000-8000-000000000001`.
- `signUp` signs the user in immediately (no email confirmation).

### Mock storage

`createMockStorageUploader()` reports progress in 6 steps over 1.2 s, honours the abort signal
and stores the file in an in-memory map (`src/lib/storage/mock-files.ts`). Handlers then return
a `blob:` URL for that file as `fileUrl`; seeded receipts point to
`public/mock/scontrino-esempio.svg` or `.pdf`. `POST /v1/receipts/{id}/complete` returns
`409 UPLOAD_MISSING` if the file was never "uploaded", like the real backend.

## In-memory database (`src/mocks/`)

| File                    | Content                                                               |
| ----------------------- | --------------------------------------------------------------------- |
| `handlers.ts`           | One MSW handler per contract endpoint, with auth and input validation |
| `db.ts`                 | Receipts, extractions, seeding, simulated processing                  |
| `receipts.ts`           | Input parsers and list filtering/pagination                           |
| `stats.ts`              | `/v1/stats` and `/v1/stats/dataset`                                   |
| `settings.ts`           | AI settings, saved keys, mock model catalogue                         |
| `usage.ts`              | Recorded LLM calls and usage summaries                                |
| `reconciliation.ts`     | Bank accounts, imported statements, reconciliation                    |
| `parse-csv.ts`          | CSV parser for statement import (`;`, `,` or tab, quoted fields)      |
| `data.ts`               | `buildMe`, `buildAiSettings`, platform quota                          |
| `cursor.ts`, `dates.ts` | Cursor encoding and date helpers                                      |

State lives in module-level maps in the page. **Reloading the page resets everything** (the
session cookie survives, so the user stays signed in with freshly seeded data).

### Seed data

On a user's first request 30 example receipts are created, spread over roughly 13 months, so the
dashboard and the list (more than one page of 20) are populated immediately.

Emails starting with `vuoto` (for example `vuoto@pitock.test`) get **no** seed data, to test
empty states.

### Simulated processing

After `complete`, a receipt moves to `processing` after 500 ms and to `extracted` after
2500 ms (`mockTiming` in `db.ts`, adjustable in tests). The status advances when it is read.

## Simulating failures

| Trigger                                                    | Result                                                                                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Upload a file whose name contains `non-scontrino`          | Extraction fails with `NOT_A_RECEIPT`                                                                                  |
| File name contains `chiave-non-valida`                     | `USER_KEY_INVALID` with a user key (falls back to the platform if fallback is on), `LLM_UNAVAILABLE` with the platform |
| File name contains `quota-esaurita`                        | `PLATFORM_QUOTA_EXCEEDED`                                                                                              |
| Upload the same file twice                                 | `409 DUPLICATE` with `duplicateOf`                                                                                     |
| File larger than 10 MB at `upload-url`                     | `413 FILE_TOO_LARGE`                                                                                                   |
| API key containing `invalid` or `non-valida` / `nonvalida` | Key test: `USER_KEY_INVALID`                                                                                           |
| API key containing `quota`                                 | Key test: `USER_KEY_QUOTA`                                                                                             |
| API key containing `offline`                               | Key test: `LLM_UNAVAILABLE`                                                                                            |
| Model id matching `inesistente` or `unavailable`           | Key test: `LLM_UNAVAILABLE`                                                                                            |
| Models for Anthropic/OpenAI without a saved key            | `409 USER_KEY_MISSING` (OpenRouter's list is public)                                                                   |
| Non-UUID id in a path                                      | `400 VALIDATION_ERROR` (not 404, like the backend)                                                                     |

Every simulated LLM call (extraction, re-extraction, key test) is recorded in the mock usage
log, so `/settings/usage` and the platform quota reflect it.

### Chat

`POST /v1/chat` does not call a model: it answers with a "(Demo)" sentence containing the total
spend and receipt count, and a bar chart by category when there is more than one category.

## Keeping the mocks aligned with the backend

`tests/unit/mock-backend-parity.test.ts` runs the handlers in Node (`msw/node`) and checks
behaviours that must match the real backend (normalisation of manual input, error codes,
state transitions). Responses are typed with `components["schemas"]`, so a contract change that
breaks a handler shows up in `pnpm typecheck`. When you add an endpoint to the client, add its
handler too; otherwise mock mode, component tests and e2e will fail on that call.
