# API client

All calls to `pitock-api` go through one typed client in `src/lib/api/`. Components never call
`fetch` directly.

| File            | Purpose                                                                         |
| --------------- | ------------------------------------------------------------------------------- |
| `schema.d.ts`   | Generated from the OpenAPI contract. Do not edit by hand.                       |
| `enums.ts`      | Generated runtime arrays of the contract enums. Do not edit by hand.            |
| `client.ts`     | `createApiClient`, the app-wide `api` instance, `unwrap`.                       |
| `errors.ts`     | `ApiError`, status → code mapping, Italian messages, helper predicates.         |
| `query-keys.ts` | TanStack Query keys and `invalidateAfterExtraction`.                            |
| `mocking.ts`    | `ensureMocking()`: starts the MSW worker in mock mode before the first request. |

## Contract and code generation

```mermaid
flowchart LR
  api["pitock-api<br/>GET /openapi.json"] -- pnpm api:sync --> json["openapi/openapi.json"]
  json -- "pnpm api:types<br/>(openapi-typescript)" --> schema["src/lib/api/schema.d.ts"]
  json -- "scripts/api-enums.mjs" --> enums["src/lib/api/enums.ts"]
```

- `pnpm api:sync` (`scripts/api-sync.mjs`) reads `NEXT_PUBLIC_API_URL` from `.env` / `.env.local`
  (default `http://localhost:8787`), downloads `${NEXT_PUBLIC_API_URL}/openapi.json`, checks that
  it has `openapi` and `paths`, and writes `openapi/openapi.json`.
- `pnpm api:types` runs `openapi-typescript` to produce `schema.d.ts`, then
  `scripts/api-enums.mjs` and Prettier to produce `enums.ts`.

`enums.ts` exports one `as const` array per enum (`categories`, `paymentMethods`, `mimeTypes`,
`receiptSources`, `receiptStatuses`, `aiProviders`, `aiModes`, `sizeUnits`, `avoidabilities`,
`bankAccountKinds`) together with an `…Exact` constant whose type fails to compile if the array
and the schema enum ever differ. To add an enum, add an entry to `ENUMS` in
`scripts/api-enums.mjs` and rerun `pnpm api:types`.

Both generated files and `openapi/openapi.json` are committed. CI regenerates them and fails on
any diff (see [Testing → CI](testing.md#ci)).

## The client

```ts
import { api, unwrap } from "@/lib/api/client";

const detail = await unwrap(api.GET("/v1/receipts/{id}", { params: { path: { id } }, signal }));
```

`api` is `createClient<paths>()` from `openapi-fetch`, so paths, parameters, bodies and
responses are all typed from `schema.d.ts`. It is created with:

- `baseUrl: env.NEXT_PUBLIC_API_URL`;
- a token source backed by `getAuthProvider()` (Supabase or mock);
- `beforeRequest: ensureMocking` (no-op unless mock mode is on);
- `onSessionExpired`: sign out (errors ignored) and `window.location.assign("/login")`.

### Auth header and 401 handling

```mermaid
sequenceDiagram
  participant C as Hook
  participant F as authFetch
  participant A as AuthProvider
  participant API as pitock-api
  C->>F: request
  F->>F: await beforeRequest()
  F->>A: getAccessToken()
  F->>API: request + Authorization: Bearer <token>
  API-->>F: 401
  F->>A: refreshSession()
  alt new token
    F->>API: retry once with the new token
    API-->>F: response (returned unless 401)
  end
  F->>A: onSessionExpired → signOut, go to /login
  F-->>C: original 401 response
```

- Without a token the `Authorization` header is removed rather than sent empty.
- The request is cloned before the first attempt so the body can be sent again.
- Only one retry is made.

### `unwrap`

`openapi-fetch` returns `{ data, error, response }`. `unwrap` turns that into the shape TanStack
Query expects: it returns `data`, or throws an `ApiError` when `error` is set or the response is
not `ok`; a thrown `fetch` (network failure, abort) becomes `ApiError.network()`.

## Errors (`errors.ts`)

The backend error body is `{ error: { code, message, requestId } }`; for duplicates it also has
`duplicateOf`. `ApiError` exposes:

| Field           | Meaning                                                               |
| --------------- | --------------------------------------------------------------------- |
| `code`          | Backend code, or a code derived from the status                       |
| `status`        | HTTP status; `0` for network errors                                   |
| `message`       | Italian, user-facing text from `it.apiErrors` (`UNKNOWN` as fallback) |
| `requestId`     | From the body, for support/logs                                       |
| `duplicateOf`   | Receipt id of the existing duplicate                                  |
| `serverMessage` | The backend's technical English message, for logs only                |

When the body is not a valid error body, the code is derived from the status:

| Status      | Code                    |
| ----------- | ----------------------- |
| 400         | `VALIDATION_ERROR`      |
| 401         | `UNAUTHORIZED`          |
| 403         | `FORBIDDEN`             |
| 404         | `NOT_FOUND`             |
| 409         | `INVALID_STATE`         |
| 413         | `FILE_TOO_LARGE`        |
| 415         | `UNSUPPORTED_FILE_TYPE` |
| 422         | `UPLOAD_MISMATCH`       |
| 429         | `RATE_LIMITED`          |
| 502         | `PROVIDER_UNAVAILABLE`  |
| 503         | `SERVICE_UNAVAILABLE`   |
| other ≥ 500 | `INTERNAL`              |
| other       | `UNKNOWN`               |

Helpers:

- `apiErrorMessage(code)` – Italian message for any code.
- `needsAiSettings(code)` – true for `USER_KEY_MISSING`, `USER_KEY_INVALID`, `USER_KEY_QUOTA`,
  `PLATFORM_QUOTA_EXCEEDED`, `AI_NOT_CONFIGURED` (the UI then links to `/settings/ai`).
- `suggestsOwnKey(code)` – true for `PLATFORM_QUOTA_EXCEEDED` and `AI_NOT_CONFIGURED`.
- `isApiError(error)`.

To support a new backend error code, add its message to `it.apiErrors` in `src/lib/i18n/it.ts`;
the type `ApiErrorCode` is derived from that object.

## Query keys (`query-keys.ts`)

Keys are hierarchical so related data can be invalidated together.

```
["me"]
["receipts"]
  ["receipts", "list", query]
  ["receipts", "detail", id]
  ["receipts", "extractions", id]
  ["receipts", "stats", query]
  ["receipts", "stats", "dataset", query]
  ["receipts", "reconciliation", query]
["bankAccounts"]
["settings", "ai"]
  ["settings", "ai", "models", provider]
["usage"]
  ["usage", "summary", query]
  ["usage", "calls"]
```

Stats, dataset and reconciliation sit under `["receipts"]` on purpose: invalidating
`queryKeys.receipts.all()` after any receipt change refreshes lists, details, dashboard and
reconciliation at once.

`invalidateAfterExtraction(queryClient)` invalidates `receipts`, `me`, `settings.ai` and
`usage`, because an extraction changes the receipts, the platform quota and the token usage.

Query parameter types (`ReceiptListQuery`, `StatsQuery`, `StatsDatasetQuery`, `UsageQuery`,
`ReconciliationQuery`) are derived from `paths` in the generated schema.

## Endpoints used by the frontend

| Endpoint                                                                  | Used by                          |
| ------------------------------------------------------------------------- | -------------------------------- |
| `GET /v1/me`                                                              | `auth/useMe`                     |
| `POST /v1/receipts/upload-url`                                            | capture pipeline                 |
| `POST /v1/receipts/{id}/complete`                                         | capture pipeline                 |
| `POST /v1/receipts/manual`                                                | manual entry                     |
| `GET /v1/receipts`                                                        | receipt list                     |
| `GET`, `DELETE /v1/receipts/{id}`                                         | receipt detail, capture pipeline |
| `GET /v1/receipts/{id}/extractions`                                       | extraction history               |
| `PATCH /v1/extractions/{id}`                                              | extraction form                  |
| `POST /v1/receipts/{id}/reextract`                                        | re-extract dialog, capture retry |
| `PUT /v1/avoidability`                                                    | dashboard                        |
| `PATCH`, `DELETE /v1/entries/{target}/{id}`                               | dashboard drill-downs            |
| `GET /v1/stats`, `GET /v1/stats/dataset`                                  | dashboard, data export           |
| `POST /v1/chat`                                                           | chat                             |
| `GET`, `POST /v1/bank-accounts`, `DELETE /v1/bank-accounts/{id}`          | reconciliation                   |
| `POST /v1/bank-accounts/{id}/import`, `POST /v1/bank-accounts/categorize` | reconciliation                   |
| `GET /v1/reconciliation`                                                  | reconciliation, dashboard        |
| `GET`, `PUT /v1/settings/ai`                                              | AI settings                      |
| `PUT`, `DELETE /v1/settings/ai/keys/{provider}`                           | AI settings                      |
| `GET /v1/settings/ai/models`, `POST /v1/settings/ai/test`                 | AI settings                      |
| `GET /v1/usage`, `GET /v1/usage/calls`                                    | usage page                       |
| `DELETE /v1/account`                                                      | account page                     |

## Adding a new call

1. Make sure the endpoint is in `openapi/openapi.json` (`pnpm api:sync && pnpm api:types`).
2. Add a hook in the owning feature's `hooks/` using `api.*` + `unwrap`, passing `signal` from
   the query function.
3. Add a key to `queryKeys` (under `receipts` if the data depends on receipts).
4. Add or update the MSW handler in `src/mocks/handlers.ts` so mock mode and tests keep working.
