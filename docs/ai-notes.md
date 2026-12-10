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

## A1: Resident API Mocks (`mocks/resident.ts`)
- Implemented stateful typed mocks for all resident endpoints with 5 Lublin facilities (Orlik przy ul. Husarskiej, Pływalnia SP 5, Orlik Czechów SP 16, Sala gimnastyczna SP 23, Hala IX LO) covering all 3 facility types and all 4 statuses.
- Added dynamic availability slots in `Europe/Warsaw` local hours across all 4 states (`free`, `booked`, `school_hours`, `closed`), automatic hold expiration (including seeded ~30s expiring reservation #102 for S2 and 45s holds for newly booked slots), deterministic 409 race-conflict slot (facility 1 at 19:00), seeded paid reservation #101 with valid lock code `SPD-4821`, and lock simulator rate limiting (429 after 5 failed attempts or code `429`).
- Verified `npm run lint` and `npx tsc --noEmit`.

## A2 & A3: Facilities List and Detail (`/facilities`, `/facilities/[id]`)
- Built mobile-first `/facilities` page with facility cards (Polish type labels: Basen / Orlik / Sala gimnastyczna, address, hourly price, status badge), type filter pills, and loading/error/empty states.
- Built `/facilities/[id]` page with 5s `usePolling` status refresh, `<input type="date">` defaulting to today in `Europe/Warsaw`, API-driven slot grid (rendering only server-returned slots with disabled non-free states and `reason` text), sticky booking summary bar with "Zarezerwuj", and HTTP 409 handling ("Ktoś właśnie zajął ten termin. Wybierz inny.") with automatic slot reload.
- Caught and fixed potential loading-spinner flicker during background polling when an initial fetch fails by using `hasLoadedFacilityRef`.
- Verified `npm run lint` and `npx tsc --noEmit`.

## A4, A5 & A6: Payment, QR Ticket, and My Reservations
- Built `/reservations/[id]/pay` (A4) with server-driven `expires_at` countdown, paid auto-redirect to ticket, mock "Zapłać" flow, and automatic refetch on countdown 0 or payment error displaying the S2 screen ("Rezerwacja wygasła, termin wrócił do puli" + "Wybierz ponownie").
- Built `/reservations/[id]/ticket` (A5) on a high-contrast pure white card with `QRCodeSVG` (`qr_payload`), large monospace code with copy button, validity window (`Europe/Warsaw`), live start/end countdown, Polish status badge (Aktywny / Unieważniony / Wygasły), and quick link to the facility's lock simulator.
- Built `/reservations` (A6) listing `/api/reservations/mine/` mapped with facility details, direct links to ticket/payment, live hold countdowns, inline cancellation confirmation (`DELETE /api/reservations/{id}/`), and loading/error/empty states.
- Verified `npm run lint` and `npx tsc --noEmit`.

## A7: Public Lock Simulator (`/lock/[facilityId]`)
- Built standalone public `/lock/[facilityId]` kiosk page requiring no login.
- Displays facility name, large uppercase monospace access-code input, and "Otwórz" button posting to `POST /api/locks/{facility_id}/open/`.
- Implemented full-screen green "OTWARTE" and full-screen red "ODMOWA" screens with reason text, HTTP 429 handling ("Zbyt wiele prób, spróbuj później"), and automatic 5-second reset back to the idle screen.
- Verified `npm run lint` and `npx tsc --noEmit`.

## A8: Interactive Leaflet Map on `/facilities`
- Created client-only `components/resident/FacilityMap.tsx` using `react-leaflet` + OpenStreetMap tiles, loaded via `next/dynamic(..., { ssr: false })`.
- Used custom `L.divIcon` status-colored pins (avoiding broken default webpack marker PNG paths), automatic bounds fitting for Lublin facilities, and popups linking directly to `/facilities/[id]`.
- Added "Lista / Mapa" toggle on `/facilities` synced with facility type filters.
- Verified `npm run lint`, `npx tsc --noEmit`, and `npm run build`.

## A9: Polish & End-to-End 375 px Mobile Verification
- Verified full resident workflow at 375×812 mobile viewport against a production build (`npm run build && npm run start`):
  - Root redirect `/` → `/facilities`, 5 Lublin facilities, type filters, and Leaflet "Mapa" / "Lista" toggle.
  - 409 conflict on `/facilities/1` (`19:00–20:00`) displaying "Ktoś właśnie zajął ten termin. Wybierz inny." and reloading slot as "Zajęte".
  - S1 happy path: reserve `17:00–18:00` → live payment countdown → mock pay → high-contrast white QR ticket (`QRCodeSVG` + monospace code) → `/lock/1` full-screen green "OTWARTE".
  - Lock simulator negative cases: wrong code → full-screen red "ODMOWA" + reason; `429` → "Zbyt wiele prób, spróbuj później".
  - S2 hold expiration: `/reservations/102/pay` showing "Rezerwacja wygasła, termin wrócił do puli" + "Wybierz ponownie" returning to `/facilities/2` with the `18:00–19:00` slot freed back to "Wolny".
  - `/reservations` list and confirmed inline cancellation updating reservation status to "Anulowana".
- Caught and fixed two 375 px mobile polish details from visual testing: prevented brand text wrapping in `ResidentHeader` and switched `/facilities` filter chips from horizontal scroll to `flex-wrap`.
- Final verification: `npm run lint`, `npx tsc --noEmit`, and `npm run build` all pass cleanly.
