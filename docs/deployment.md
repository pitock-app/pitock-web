# Deployment

## Vercel

The app is deployed as its own Vercel project (framework preset Next.js, build command
`pnpm build`). There is no `vercel.json`; all behaviour is defined in `next.config.ts` and
`src/proxy.ts`.

Checklist for a new environment:

1. Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for
   Preview and Production (see [Configuration](configuration.md)). Because they are
   `NEXT_PUBLIC_*`, a change requires a new build.
2. Do **not** set `NEXT_PUBLIC_API_MOCKING=true` for Production: the build fails on purpose. On
   Preview it is allowed and turns the deployment into a self-contained demo.
3. Allow the frontend origins in the backend CORS configuration (`ALLOWED_ORIGIN_REGEX` in
   `pitock-api`, as noted in the [README](../README.md#️-deploy-vercel)).
4. In Supabase Auth, allow `<origin>/auth/callback` as a redirect URL: sign-up confirmation
   emails point to `/auth/callback?next=/onboarding`.

### Rendering model

The root layout reads the `x-nonce` request header, so **every page is rendered dynamically**
on each request. This is required for a nonce-based CSP (see the Next.js guide in
`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`). Static files in
`public/` and `_next/static` are served without going through the proxy.

## Security headers and CSP

Static headers from `next.config.ts`, applied to `/:path*`:

| Header                   | Value                             |
| ------------------------ | --------------------------------- |
| `Referrer-Policy`        | `strict-origin-when-cross-origin` |
| `X-Content-Type-Options` | `nosniff`                         |

`Content-Security-Policy` is set per request by `src/proxy.ts` with a fresh nonce
(`src/lib/csp.ts`):

| Directive         | Value                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `default-src`     | `'self'`                                                                                          |
| `script-src`      | `'self' 'nonce-<nonce>' 'strict-dynamic'` (+ `'unsafe-eval'` in development only)                 |
| `style-src`       | `'self' 'unsafe-inline'` (inline `style` attributes, e.g. chart widths, cannot use a nonce)       |
| `img-src`         | `'self' blob: data: <supabase origin>`                                                            |
| `font-src`        | `'self' data:`                                                                                    |
| `connect-src`     | `'self' blob: data: <api origin> <supabase origin> <supabase ws origin>` (+ `ws:` in development) |
| `frame-src`       | `'self' blob: <supabase origin>` (PDF viewer)                                                     |
| `worker-src`      | `'self' blob:` (MSW worker in mock mode, `blob:` workers created by `heic2any`)                   |
| `manifest-src`    | `'self'`                                                                                          |
| `media-src`       | `'self' blob:`                                                                                    |
| `object-src`      | `'none'`                                                                                          |
| `base-uri`        | `'self'`                                                                                          |
| `form-action`     | `'self'`                                                                                          |
| `frame-ancestors` | `'none'`                                                                                          |

Origins come from `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SUPABASE_URL`; an empty or invalid URL
contributes nothing. If you add a third-party origin (fonts, analytics, another storage host),
it must be added in `contentSecurityPolicy()`; `tests/unit/csp.test.ts` and
`tests/e2e/csp.spec.ts` cover the policy.

Redirects issued by the proxy carry `Cache-Control: private, no-store` because they may include
refreshed session cookies.

## Web app manifest and icons

- `public/manifest.webmanifest`: `name`/`short_name` "Pitock", `lang: "it"`, `id` and
  `start_url` `/dashboard`, `scope: "/"`, `display: "standalone"`, background and theme colour
  `#f8fafc`, PNG icons 192 and 512 (plus a 512 maskable icon) in `public/icons/`, and the SVG
  logo; categories `finance`, `productivity`.
- `src/app/layout.tsx` metadata links the manifest, the SVG and PNG favicons, the Apple touch
  icon (`/icons/apple-touch-icon.png`) and sets `appleWebApp.capable`. The viewport uses
  `viewportFit: "cover"` and a light/dark `themeColor`.
- The manifest and `icons/` are excluded from the proxy matcher, so they are served without auth.

There is no offline service worker: the app needs the network.

## Share target worker

`public/share-sw.js` implements the service-worker side of a Web Share Target: it intercepts a
`POST /add/share` with multipart field `files`, stores each file in the Cache Storage bucket
`pitock-share-target` (name in an `x-file-name` header), and redirects to `/add?shared=1`.
`src/features/capture/lib/shared-files.ts` provides the page side:

- `registerShareWorker()` registers `/share-sw.js` (skipped in mock mode, where the root scope
  belongs to the MSW worker, and when service workers are unavailable);
- `takeSharedFiles()` reads the cached files as `File` objects and deletes the cache.

As of this version these two functions are not called anywhere in `src/`, and
`manifest.webmanifest` has no `share_target` entry, so sharing into the web app is not active.
Wiring it up requires adding a `share_target` (action `/add/share`, method `POST`,
`enctype: multipart/form-data`, a `files` param) to the manifest, calling
`registerShareWorker()` at startup, and feeding `takeSharedFiles()` into the upload queue when
`/add?shared=1` loads.

## Pre-deploy checks

The CI pipeline (lint, format, typecheck, unit tests, build, Playwright e2e in mock mode,
Lighthouse accessibility) is described in [Testing → CI](testing.md#ci). To verify a Preview
deployment against the real backend:

```bash
E2E_BASE_URL=https://<preview-url> E2E_EMAIL=… E2E_PASSWORD=… pnpm e2e
```

Mock-only specs are skipped automatically in that mode.
