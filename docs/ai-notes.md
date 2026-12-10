# AI notes

## Initial repo bootstrap
- Generated the initial Next.js App Router frontend scaffold, Polish mobile-first landing page, sample facility cards, PWA manifest/service worker, and frontend environment example.
- Verified `npm run lint`, `npm run build`, and `npm audit`; all pass with zero reported vulnerabilities. Patched PostCSS is pinned through npm overrides to avoid the vulnerable version bundled by Next.js 15.

## Shared Setup (Person A)
- Migrated Next.js App Router to root `app/` (`--no-src-dir` structure matching the Person A / Person B file-ownership contract) while preserving existing PWA files (`public/sw.js`, `public/manifest.webmanifest`, `public/icon.svg`, `app/register-sw.tsx`).
- Added Tailwind CSS v4 (`@tailwindcss/postcss`), Prettier (`.prettierrc`), and allowed resident dependencies (`qrcode.react`, `leaflet`, `react-leaflet`, `@types/leaflet`).
- Created shared contract modules: `types/index.ts` (resident + Person B domain types), `lib/auth/token.ts`, `lib/api/errors.ts`, `lib/api/client.ts` (Bearer auth, 204 handling, `ApiError`, 401 redirect with exemptions for `/api/locks/` and `/api/auth/login/`, mock router hook), `lib/hooks/usePolling.ts`, `lib/format/time.ts` (`Europe/Warsaw` + `pl-PL`), `mocks/index.ts`, `mocks/resident.ts` (stub), `mocks/admin.ts` (stub for Person B), and placeholders for all routes.
- Caught and fixed invalid `<RegisterServiceWorker />` placement outside `<body>` in `app/layout.tsx`, and switched to offline-safe CSS font tokens so production builds do not fail without Google Fonts network access.
- Verified `npm run lint`, `npx tsc --noEmit`, and `npm run build`.

## Person B — B2 admin mocks (`feat/admin-mocks`)

- Generated `frontend/mocks/admin.ts`: in-memory mocks for `/api/auth/login/` + `/api/auth/me/` (users `mieszkaniec` / `szkola` / `mosir`, any non-empty password; token `mock-token:<username>`), school blocks/closed dates/restrictions (CRUD, Polish 400 errors for overlap and start >= end, 403 for another school's facility), operator reservations (all 4 statuses, facility/date/status filters), access events (granted + denied), alerts (one unresolved `wrong_attempts`), facility price PATCH, check-in POST, and a fallback `GET /api/facilities/` (school admins see only their school's facilities). Role checks return 401/403 so the guards can be tested.
- Sample dates are generated relative to "now" so the date filter shows data for today.
- Added `LoginRequest`, `LoginResponse`, `OperatorReservation` and `AlertType` to the Person B section of `types/index.ts` (shared file, flagged to Person A).
- Verified: tsc, lint and build pass; ran a Node smoke test against every route (login, role checks, CRUD, filters, overlap and validation errors, non-admin paths fall through to `handled: false`).

## Person B — B3 auth (`feat/auth`)

- Generated `frontend/lib/auth/AuthContext.tsx`: `AuthProvider` + `useAuth()` returning `{user, loading, login, logout}`. On start it calls `/api/auth/me/` only if a token exists and clears the token on failure; `login` returns the user so the login page can redirect by role; `ROLE_HOME` maps each role to its landing page.
- Wrapped `children` in `<AuthProvider>` in `app/layout.tsx` (stays a server component; shared file, flagged to Person A). Prettier also re-wrapped one existing line there.
- Known issue flagged to Person A: `apiFetch` redirects to `/login` on any 401 except `/api/locks/` and login, so a stale token makes `/api/auth/me/` redirect away from public pages such as `/lock/...`. Suggested fix: add `/api/auth/me/` to `isAuthRedirectExempt` in `lib/api/client.ts`.
- Verified: tsc, lint and build pass. Runtime check is done together with the login page (B5).
## Person B — B1 UI kit (`feat/ui-kit`)

- Generated `frontend/components/ui/`: `Button` (primary/secondary/danger, `loading`, `disabled`, sizes), `Card`, `Spinner` + `PageSpinner`, `ErrorBox` (optional retry), `EmptyState` (optional action), `StatusBadge` (Polish labels, colour + icon + text), and an `index.ts` barrel. Tailwind only, using the shared theme colours (`forest`, `line`, `surface`, `muted`).
- Mistake caught: `CardProps` extended `HTMLAttributes` while redefining `title` as `ReactNode`, which clashed with the native `title: string` attribute. Fixed with `Omit<..., "title">`.
- Verified: `npx tsc --noEmit`, `npm run lint`, `prettier --check` and `npm run build` all pass.

## Person B — B4 guards, B5 login, B6 navigation (`feat/login-guards-nav`)

- Generated `components/nav/RequireRole.tsx` (spinner while loading, redirect to `/login` when logged out, "Brak dostępu" for the wrong role), `AdminHeader.tsx` (title, links with optional badge, username, "Wyloguj"; links scroll sideways on phones), `ResidentBottomNav.tsx` ("Obiekty", "Moje rezerwacje", "Wyloguj").
- Layouts: `app/school/layout.tsx` (`school_admin`), `app/operator/layout.tsx` (`mosir_admin`), and the two resident layouts `app/facilities/layout.tsx` + `app/reservations/layout.tsx` (`resident`; created once, Person A informed). `/school` and `/operator` redirect to their first page; placeholder pages for B7–B12.
- `/login`: required-field validation, loading button, "Nieprawidłowy login lub hasło." on 400/401, redirect by role (also for an already logged-in user).
- Mistake caught by the browser test: the "Brak dostępu" screen had no way to log out, so a user logged in with the wrong role was stuck. Added "Wyloguj i zmień konto".
- Mistake caught: running Prettier on whole folders rewrote Person A's files (only CRLF -> LF line endings, from `core.autocrlf=true`). Reverted; Prettier is now run only on my own files.
- Verified: tsc, lint and build pass. Headless Edge test at 375 px against the mocks (21 checks): logged-out redirects, validation, wrong password, each role's redirect, wrong-role "Brak dostępu", `/login` while logged in, logout clears the token, session restored on reload, stale token -> `/login`, `/lock/1` stays public.

## Person B — B7–B9 school panel (`feat/school-panel`)

- Generated shared helpers in `components/ui/`: `FormField` + `inputClass`, `FacilitySelect` + `facilityName`, and `data.ts` with `useApiData` (GET with loading/error/reload), `useFacilities` and `getErrorMessage` (Polish message from `ApiError.detail`, never a stack trace).
- `app/school/_components/`: `FacilityPicker` (loads the school's facilities with loading/error/empty states, renders content for the selected one) and `CollisionList` (S3: shows "Kolizje" **only** if a save response contains `affected_reservations` / `collisions` / `conflicts`; no collision logic on the frontend).
- `/school/blocks`: table with Polish weekday names, add/edit form (start < end validated), delete with confirmation, API errors shown (e.g. overlap). Times from the API are cut to HH:MM in case the backend sends HH:MM:SS.
- `/school/closed-dates`: list with long Polish dates, add form (date + reason), delete with confirmation, "Kolizje" list if returned.
- `/school/restrictions`: two optional number fields (1..120 / 1..1000), PUT, success message. Empty fields are omitted from the payload [ASSUMED: backend treats a missing key as "no restriction"].
- Mistake caught (screenshot): the hours table's min-width stretched the whole one-column grid past 375 px. Fixed with `grid-cols-[minmax(0,1fr)]` so only the table scrolls.
- Mistake in my own test setup: stopping headless Edge by PID didn't close it, so later runs reused an already-logged-in browser and clicks landed on the wrong page (looked like the form "submitted itself"). Fixed cleanup to stop Edge by its profile folder; re-ran everything in clean browsers. Also switched form setters to functional updates (harmless, safer).
- Verified: tsc, lint, build pass. Headless Edge at 375 px against mocks: auth suite 21/21, school suite 23/23 (facility filter, CRUD, client and API validation errors, duplicate date, restrictions save + persistence, no horizontal overflow).

## Person B — B13 PWA (`feat/pwa`)

- `app/manifest.ts` (Next.js `MetadataRoute.Manifest`, served at `/manifest.webmanifest`): name, short_name, `start_url: "/"`, `display: "standalone"`, theme/background `#f5f5ef`, 192/512 PNG icons + a 512 maskable icon. Replaces the starter `public/manifest.webmanifest` (two files would clash on the same URL).
- Icons in `public/icons/` (192, 512, maskable 512, 180 apple-touch-icon) rendered from the existing `public/icon.svg` with headless Edge, so no image library was added. "any" icons keep transparent rounded corners; maskable/apple are full-bleed with the bolt inside the safe zone.
- `public/sw.js` rewritten: cache-first for static assets only (`/_next/static/`, `/icons/`, static file extensions without a query); never `/api/`, HTML pages or cross-origin requests. Old caches are deleted on activate. The starter SW cached `/` (HTML), which went against the "static only" rule.
- `components/pwa/RegisterSW.tsx` registers `/sw.js` after `load`, production only. Replaces the starter `app/register-sw.tsx`.
- `app/layout.tsx` (shared): uses `RegisterSW`, adds icons + apple-touch-icon metadata, drops the manual `manifest` link (Next adds it from `app/manifest.ts`), and adds `viewportFit: "cover"` so `env(safe-area-inset-bottom)` in the resident bottom nav works on iPhones.
- Verified on a production build (`next build && next start`) with headless Edge, 20/20 checks: manifest fields and icons served as PNG, head tags (manifest, apple-touch-icon, theme-color, viewport-fit, apple web app capable), SW activated and controlling the page, cache holds only static files (no `/api/`, no HTML), `Page.getInstallabilityErrors` returns none, login still works with the SW active.
- Not verified yet: real "Add to home screen" on Android Chrome and iOS Safari (needs a phone and HTTPS, e.g. a deployed preview).
## Person B — B10–B12 MOSiR panel (`feat/operator-panel`)

- `/operator/reservations`: table (facility name, user, date, time range, status badge, PLN price) with facility / date / status filters sent as query params, "Dzisiaj" and "Wyczyść" buttons, empty state for no results.
- `/operator/access-events`: table (time, facility, code in monospace, green "Wpuszczono" / red "Odmowa" with icons, reason), polled every 5 s with `usePolling`; facility filter remounts the log so polling restarts immediately. A failed poll keeps the last data and shows a warning.
- `/operator/alerts`: unresolved first and highlighted, "5 błędnych prób kodu" for `wrong_attempts` (unknown types shown raw), "Oznacz jako rozwiązany" -> `PATCH {resolved: true}`, polled every 10 s.
- S6: `components/nav/OperatorHeader.tsx` polls alerts every 10 s and shows the unresolved count as a badge on "Alerty"; the alerts page fires an event after resolving so the badge updates at once.
- Added `components/ui/ReservationStatusBadge.tsx` (Polish labels, colour + icon + text; Person A can reuse it).
- Mock: the access-events endpoint now adds a random lock attempt every ~15 s so polling is visible in demos.
- Mistakes caught in my own browser test: one check picked the header menu's first `<li>` instead of the alerts list, and the polling check passed vacuously (counted 0 rows while the table was reloading). Fixed both; the polling check now really sees 5 -> 6 rows.
- Verified: tsc, lint, build pass; headless Edge at 375 px against mocks, 20/20 checks (filters, empty state, status labels, polling, resolve + instant badge update, no overflow).

## Person B — B16 polish (`feat/polish`)

- Added a test switch to `mocks/admin.ts`: `localStorage.spd_mock_fail = "<path prefix>"` makes matching mock requests fail with 500, so error states can be checked without a backend. Remove the key to return to normal.
- Full sweep on merged `main` with headless Edge at 375 px, against mocks:
  - auth 21/21 (each role's redirect, guards, "Brak dostępu", `/login` while logged in, logout, stale token, `/lock` public),
  - school 23/23, operator 20/20,
  - error/empty/loading 33/33 checks: every admin page shows a Polish error box with a working "Spróbuj ponownie" (no stack traces), failed delete/resolve keep the data, a failed poll keeps the last data with a warning and recovers, login 500 shows the server message instead of "wrong password", empty state for a facility with no blocks, spinners shown while loading, nothing wider than 375 px.
  - PWA 20/20 was run on the PWA branch's production build (unchanged since).
- `tsc --noEmit`, `npm run lint` and `next build` pass. `prettier --check` reports only CRLF line endings on Windows checkouts (`--end-of-line auto` passes); suggested a repo `.gitattributes` with `* text=auto eol=lf` to the team.
- Still open (Person A's shared file): `lib/api/client.ts` redirects to `/login` on a 401 from `/api/auth/me/`, so a stale token on a public page (`/lock/...`) kicks the user to the login page. Fix: add `/api/auth/me/` to `isAuthRedirectExempt`.
- Mistake caught in my own test: the loading-spinner check ran after my helper's 1.5 s wait, when the 250 ms mock delay had already finished. Re-checked by navigating without the wait; spinners do show.

## Person B — shared fixes (`fix/shared-client-and-eol`, review by Person A)

- `lib/api/client.ts` (Person A's file, minimal change): added `/api/auth/me/` to `isAuthRedirectExempt`, so a stale token no longer redirects public pages (`/lock/...`) to `/login`; `AuthProvider` clears the token and `RequireRole` still redirects protected pages. Also stopped forcing `Content-Type: application/json` when the body is `FormData` (multipart check-in photo needs the browser-set boundary).
- Added `.gitattributes` (`* text=auto eol=lf`, PNG etc. binary). The index was already all LF, so no file contents change; Windows working copies now match Prettier.
- Verified: new regression test (stale token: `/lock/1` stays public and the token is cleared; `/operator/alerts` still redirects to `/login`) and the auth suite 21/21; tsc and lint pass. Prettier still flags one pre-existing long line in `client.ts` that I left untouched.
