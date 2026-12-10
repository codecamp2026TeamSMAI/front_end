# AI notes

- Generated the initial Next.js App Router frontend scaffold, Polish mobile-first landing page, sample facility cards, PWA manifest/service worker, and frontend environment example.
- Verified `npm run lint`, `npm run build`, and `npm audit`; all pass with zero reported vulnerabilities. Patched PostCSS is pinned through npm overrides to avoid the vulnerable version bundled by Next.js 15.
- Known limitation: facility content is presentation-only seed data; authentication, live availability, bookings, and API integration are not implemented yet.
