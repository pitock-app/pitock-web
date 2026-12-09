# Pages and features

Every route, which feature module renders it and which backend endpoints it uses.
For the user-facing overview see the [README](../README.md#️-what-you-can-do); for how every
dashboard number is computed see [README → Metrics](../README.md#-metrics--how-they-are-computed).

## Route map

| Route               | Access     | Rendered by                             | Feature                   |
| ------------------- | ---------- | --------------------------------------- | ------------------------- |
| `/`                 | guest-only | `LandingPage`                           | `landing`                 |
| `/login`            | guest-only | `LoginForm`                             | `auth`                    |
| `/register`         | guest-only | `RegisterForm`                          | `auth`                    |
| `/auth/callback`    | public     | route handler                           | –                         |
| `/legal`            | public     | static page in `src/app/legal/page.tsx` | –                         |
| `/onboarding`       | protected  | `OnboardingChoices`                     | `settings`                |
| `/add`              | protected  | `AddReceiptTabs` + `ManualEntryForm`    | `capture`, `manual-entry` |
| `/receipts`         | protected  | `ReceiptsView`                          | `receipts`                |
| `/receipts/[id]`    | protected  | `ReceiptDetailView`                     | `receipts`                |
| `/dashboard`        | protected  | `DashboardView`                         | `dashboard`               |
| `/reconciliation`   | protected  | `ReconciliationView`                    | `reconciliation`          |
| `/settings`         | protected  | redirects to `/settings/ai`             | –                         |
| `/settings/ai`      | protected  | `AiSettingsView`                        | `settings`                |
| `/settings/usage`   | protected  | `UsageView`                             | `settings`                |
| `/settings/account` | protected  | `AccountInfo`                           | `settings`                |

Access classes are explained in [Architecture → Route protection](architecture.md#2-route-protection-srclibauthroutests).

## App shell

`src/app/(app)/layout.tsx` wraps every authenticated page in `AppShell`
(`src/components/layout/AppShell.tsx`):

- **Desktop (`md` and up)**: `Sidebar` with the nav items, the chat launcher and the account menu.
- **Mobile**: a sticky header (logo, compact account menu) and a `BottomNav` with the same nav
  items plus the chat launcher. Paddings use `env(safe-area-inset-*)`.
- A "skip to content" link targets `#main`.

Nav items (`src/components/layout/nav-items.ts`): Dashboard, **Add** (marked `primary`,
highlighted in the brand colour), Receipts, Reconciliation. Settings are reached through the
account menu (`UserMenu`), which links to `/settings/ai`, `/settings/usage` and `/settings/account`.

## Landing (`src/features/landing`)

- `src/app/page.tsx` resolves the language with `resolveLandingLang(lang, acceptLanguage)`:
  `?lang=it` or `?lang=en` wins; otherwise the first two letters of `Accept-Language` decide
  (`it` → Italian, anything else → English, missing header → Italian).
- `generateMetadata` uses the localized title and description (also for Open Graph).
- `copy.ts` holds both languages; `enCopy` is typed as `LandingCopy = typeof itCopy`, so a
  missing English string is a compile error.
- `LandingPage.tsx` is a server component: header with anchor nav (`#how`, `#features`,
  `#privacy`, `#faq`), language switch (`/?lang=…`), hero with a decorative visual
  (`aria-hidden`), "how it works", features, chat teaser, privacy, FAQ, CTA and footer link to
  `/legal`. The root `<div>` carries `lang={lang}`.
- Signed-in users never see it: the proxy redirects `/` to `/dashboard`.

## Auth (`src/features/auth`)

| Piece                | Behaviour                                                                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `LoginForm`          | `loginSchema` (Zod). On success `router.replace(safeRedirectPath(next))` + `router.refresh()`. In mock mode shows a notice that any credentials work.                                                                                                                                            |
| `RegisterForm`       | `registerSchema`: email, password (min 8), confirmation, two mandatory consent checkboxes (`terms`, `health`). Calls `signUp` with metadata `consent_at` and `consent_version`. If Supabase requires email confirmation a "check your inbox" state is shown, otherwise it goes to `/onboarding`. |
| `/auth/callback`     | Exchanges the `code` from the confirmation email for a session (`exchangeCodeForSession`) and redirects to `safeRedirectPath(next)`; the sign-up email link uses `next=/onboarding`. On failure → `/login`.                                                                                      |
| `useSession`         | Current session from `getAuthProvider()`, updated through `onSessionChange`.                                                                                                                                                                                                                     |
| `useMe`              | `GET /v1/me` (profile, AI mode, platform quota).                                                                                                                                                                                                                                                 |
| `useSignOut`         | Signs out, clears the whole TanStack Query cache, `router.replace("/login")`.                                                                                                                                                                                                                    |
| `auth-error-message` | Maps `AuthError` codes to Italian messages.                                                                                                                                                                                                                                                      |

## Onboarding (`/onboarding`)

Shown after registration. `OnboardingChoices` offers two cards: **Pitock AI** (with the
`PlatformQuotaBar` from `GET /v1/me`) linking to `/dashboard`, and **own API key** linking to
`/settings/ai`. A "skip" link goes to `/dashboard`.

## Capture: photo and file upload (`src/features/capture`)

`/add` renders `AddReceiptTabs` with three tabs: **Photo** (`CameraCapture`), **File**
(`FileDropzone`) and **Manual** (the `ManualEntryForm` passed in as a slot). The Photo and File
tabs both show the shared `UploadQueue`.

### Photo tab

- Touch devices (`(pointer: coarse)`): a file input with `capture="environment"` opens the
  system camera.
- Other devices: live webcam preview via `getUserMedia` when available.
- After a shot: preview with **rotate 90°**, **retake**, **add piece** and **use photo**.
  Long receipts can be shot in several pieces (`PiecesStrip`); the pieces are joined
  vertically into one JPEG (`stitchVertical` in `lib/image-tools.ts`) before entering the queue.

### File tab

`react-dropzone`, validated by `validateFiles` (`lib/validate-files.ts`):

| Rule                   | Value                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------- |
| Accepted types         | JPEG, PNG, WebP, HEIC, HEIF, PDF (by MIME, or by extension when the MIME is empty) |
| Max files per drop     | 20                                                                                 |
| Max input size, images | 25 MB (before resizing)                                                            |
| Max input size, PDF    | 10 MB                                                                              |
| Empty files            | rejected                                                                           |

Each rejected file gets its own reason.

### Upload pipeline (`lib/upload-pipeline.ts`)

`createUploadPipeline({ store, deps })` is a framework-free state machine; its dependencies
(`captureDeps` in `lib/capture-api.ts`) are injected so tests can replace them.
`useUploadPipeline` creates one pipeline per browser tab, so uploads continue while the user
navigates to other pages. When the session ends or the user changes, the pipeline is stopped
and the queue is reset.

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> preparing
  preparing --> hashing
  hashing --> requesting
  requesting --> uploading
  requesting --> duplicate: 409 DUPLICATE
  uploading --> completing
  completing --> processing
  processing --> done: status extracted
  processing --> failed: status failed / timeout
  preparing --> failed
  hashing --> failed
  requesting --> failed
  uploading --> failed
  completing --> failed
  failed --> queued: retry (upload step)
  failed --> processing: retry (extraction / timeout)
  done --> [*]
  duplicate --> [*]
```

| Step         | What happens                                                                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preparing`  | `prepareFile`: PDFs pass unchanged (max 10 MB). HEIC/HEIF → JPEG with `heic2any`. Images are resized by area (target ≈ 3.5 MP, short side never below 1200 px, never upscaled, within canvas limits) and re-encoded as JPEG quality 0.85 with `browser-image-compression` (main thread, no web worker). Result must be ≤ 10 MB. |
| `hashing`    | SHA-256 of the prepared file with `crypto.subtle.digest`.                                                                                                                                                                                                                                                                       |
| `requesting` | `POST /v1/receipts/upload-url` with `source`, `sha256`, `mimeType`, `sizeBytes`, optional `capturedAt` and (for files) `originalFilename`. A `DUPLICATE` error with `duplicateOf` → `duplicate`.                                                                                                                                |
| `uploading`  | `getStorageUploader().uploadToSignedUrl({ path, token, file, … })`. Supabase reports only 0 % and 100 %; the mock uploader reports intermediate progress.                                                                                                                                                                       |
| `completing` | `POST /v1/receipts/{id}/complete`.                                                                                                                                                                                                                                                                                              |
| `processing` | Polls `GET /v1/receipts/{id}` every 3 s for up to 2 min. Transient errors are retried; a 404 fails the item at the upload step.                                                                                                                                                                                                 |
| `done`       | Shows merchant, date, total, category, confidence and the sum of the line items.                                                                                                                                                                                                                                                |

- At most **3** items are in the upload steps at the same time; polling does not take a slot.
- **Retry** depends on `failedStep`: `extraction` → `POST /v1/receipts/{id}/reextract` then poll
  again; `timeout` → poll again; `upload` → start from `queued` (the backend reuses a receipt
  still in `pending_upload` for the same hash).
- **Remove** aborts the item and deletes the server receipt if one was created (404 is ignored).
- Every created, processed or deleted receipt calls `invalidateAfterExtraction` (receipts,
  `me`, AI settings and usage queries).
- `UploadQueue` sorts items as failed → needs attention → in progress → ok
  (`lib/queue-review.ts`). A finished extraction "needs attention" when confidence is low, the
  line items do not add up to the total, or merchant, total or date are missing.
- While uploads are active, `useBeforeUnloadWarning` asks for confirmation before leaving the page.

## Manual entry (`src/features/manual-entry`)

`ManualEntryForm` uses React Hook Form with `manualEntrySchema`. Amounts are typed in Italian
format (`12,50`) and parsed with `parseItalianNumber`; limits follow the `ManualReceiptInput`
contract (amounts up to `9999999999.99` with 2 decimals). Categories, payment methods and
avoidability levels come from the generated `src/lib/api/enums.ts`. Line items are managed by
`ItemsFieldArray`; `totalFromItems` can fill the total from the lines.
`toManualReceiptInput` converts form values to the API body for `POST /v1/receipts/manual`
(`useCreateManualReceipt`). `ReceiptFields` is reused by the extraction form on the detail page.

## Receipts (`src/features/receipts`)

### List (`/receipts`)

- Filters live in the query string (`period`, `from`, `to`, `category`, `status`, `source`,
  `q`), parsed by `parseReceiptFilters` (invalid values are dropped, search is trimmed to 100
  characters) and written by `serializeReceiptFilters` (defaults omitted, stable order).
- `useReceipts` is an infinite query on `GET /v1/receipts` with cursor pagination, 20 items per
  page and `keepPreviousData` while filters change. While any loaded receipt is in a pending
  status the query refetches every 3 s.
- `ReceiptTable` on desktop, `ReceiptCardList` on mobile, with `StatusBadge`, `SourceBadge` and
  `ReceiptThumbnail`.

### Detail (`/receipts/[id]`)

- `useReceipt` (`GET /v1/receipts/{id}`) refetches every 3 s while the receipt is pending.
- `ReceiptViewer` shows the original file: `<img>` for images, `<iframe>` for PDFs. Every file URL
  passes `checkFileUrl` (`lib/file-url.ts`): it must be a signed URL of the `receipts` bucket of
  the configured Supabase project (`/storage/v1/object/sign/receipts/`), or in mock mode a
  `blob:` URL or an app-local sample file. Anything else is not rendered.
- `ExtractionForm` edits the current extraction (`PATCH /v1/extractions/{id}`); `?edit=1` focuses it.
- `ReextractDialog` → `POST /v1/receipts/{id}/reextract`, optionally with another provider/model.
- `ExtractionHistory` → `GET /v1/receipts/{id}/extractions`.
- `DeleteReceiptDialog` → `DELETE /v1/receipts/{id}`.

## Dashboard (`src/features/dashboard`)

Formulas are documented in the README; this section covers the data flow.

- Filters (`period`, `from`, `to`, `store`, `category`) are read from and written to the URL by
  `useDashboardFilters` with `router.replace`. Periods: `this-month` (default), `last-month`,
  `last-12-months`, `this-year`, `custom`.
- `useStatsDataset(range)` downloads `GET /v1/stats/dataset` in pages of 1000 receipts (up to 50
  pages) and merges them (`collectDatasetPages`); `truncated` is set when pages are left over.
  A second dataset covers the history used by the forecast.
- `useBankExpenses` loads `GET /v1/reconciliation` for the same range (shared cache with the
  reconciliation page, `retry: false`). Bank expenses without a receipt are merged into the
  dataset as extra facts (`lib/bank-facts.ts`), so every chart counts them.
- `useStats` (`GET /v1/stats`) is called only when the selected period is empty, to distinguish
  "no receipts at all" from "no receipts in this period".
- Everything else is computed in the browser by pure functions in `lib/` (`dataset`, `view`,
  `products`, `forecast`, `insights`, `avoidability`, …).
- Sections (`DashboardSections.tsx`): summary, overview (by period, by category, top merchants,
  flow, calendar, by source), avoidability, products (inflation, top products, savings ranking,
  store comparison, price changes, price history, unit prices, frequency).
- Drill-downs are stored in URL params through `useUrlParam`: `pie`, `merchant`, `avoid`,
  `avoidPeriod`, `product`.
- From a drill-down list the user can change category, merchant or avoidability of a line,
  receipt or bank transaction (`PATCH /v1/entries/{target}/{id}`, `PUT /v1/avoidability`) or
  delete it (`DELETE /v1/entries/{target}/{id}`); `target` is `item`, `receipt` or `bank`.
- Card collapse state and order are stored in `localStorage` under
  `pitock.dashboard.layout.v1` (`lib/layout.ts`) and synchronised across tabs through the
  `storage` event. Reordering uses dnd-kit (`SortableCards.tsx`).
- `ChartCard` gives every chart a data-table alternative.

## Chat (`src/features/chat`)

- `ChatLauncher` is mounted twice by the app layout (sidebar entry on desktop, bottom-nav entry on
  mobile). Both open the same `ChatPanel` in a full-height dialog sliding in from the left.
- The conversation lives in a Zustand store (`store.ts`) in memory only; it is not saved on the
  server and is lost on reload.
- `useAskChat` sends `POST /v1/chat` with the last 20 messages, each truncated to 2000 characters.
- The response contains `answer`, `grounded` and `charts`. When `grounded` is false a notice
  says the numbers could not be verified. Charts (`bar`, `line`, `pie`) are rendered by
  `ChatChart` with the dashboard chart helpers; pies show the top 5 slices plus "others".
- The message list is an `<ol role="log" aria-live="polite">`.

## Reconciliation (`src/features/reconciliation`)

- **Accounts**: `GET /v1/bank-accounts`, create (`POST /v1/bank-accounts`, name + kind
  `bank | credit_card | wallet`; the kind is guessed from the name until the user picks one),
  delete (`DELETE /v1/bank-accounts/{id}`).
- **Statement import**: per account, files are read in the browser and sent base64-encoded to
  `POST /v1/bank-accounts/{id}/import` with `fileName` and `data`. Accepted extensions: CSV,
  Markdown, TXT, XLSX, XLS, ODS, PDF. Max 3 MB per file (the code comment explains that the
  base64 body must stay under the hosting platform's request body limit). The toast reports
  imported and duplicate rows and whether amounts were inverted.
- **Summary** (`ReconciliationSummary`): `GET /v1/reconciliation` for a date range — totals,
  expenses without a receipt, excluded movements (transfers, card settlements, duplicates) and
  the full list of transactions. `AccountFlow` draws a Sankey from income → accounts → other
  accounts → spending; `lib/flows.ts` keeps only net balances between two accounts and drops
  links that would close a cycle.
- **Categorize**: `POST /v1/bank-accounts/categorize` classifies uncategorised expenses.
- Every mutation invalidates `bankAccounts` and all `["receipts", "reconciliation"]` queries.

## Settings (`src/features/settings`)

`src/app/(app)/settings/layout.tsx` renders `SettingsNav` (AI provider, Token usage, Account).

### AI provider (`/settings/ai`)

`AiSettingsView` composes `AiModeSwitch` (platform / own key), `ProviderSelect`, `ApiKeyField`,
`ModelPicker` / `ModelCombobox`, `FallbackToggle` and `TestConfigButton`.

| Action                            | Endpoint                                         |
| --------------------------------- | ------------------------------------------------ |
| Read settings and quota           | `GET /v1/settings/ai`                            |
| Save mode/provider/model/fallback | `PUT /v1/settings/ai`                            |
| Save / delete an API key          | `PUT` / `DELETE /v1/settings/ai/keys/{provider}` |
| Model list                        | `GET /v1/settings/ai/models?provider=…`          |
| Test configuration                | `POST /v1/settings/ai/test` (invalidates usage)  |

The API key is sent to the backend and not kept in the browser; the backend returns key info
that the page shows instead of the key itself.

### Token usage (`/settings/usage`)

`UsageView` with `UsageKpis`, `UsageChart`, `UsageByModel` and `RecentCalls`, fed by
`GET /v1/usage` and `GET /v1/usage/calls`. The period is converted to a query by
`lib/usage-period.ts`.

### Account (`/settings/account`)

`AccountInfo` shows the email, sign-out, a data export and `DeleteAccountDialog`
(`DELETE /v1/account`). The export calls `GET /v1/stats/dataset` without parameters and
downloads the JSON as `pitock-export.json`.

## Legal (`/legal`)

A static Italian page with legal notes, privacy notice and terms. It is a draft: placeholders in
square brackets still have to be filled in.

## Error, loading and empty states

- `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx` at the root;
  `src/app/(app)/error.tsx`, `loading.tsx`, `not-found.tsx` inside the shell. Error boundaries
  use the Next.js 16 `retry` prop.
- `ErrorState` (with a retry button) and `EmptyState` are shared by all features; lists and
  charts render skeletons while loading.
