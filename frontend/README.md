# Sport po dzwonku — frontend

Next.js App Router application with TypeScript and a Polish, mobile-first starter screen.

## Run locally

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `NEXT_PUBLIC_API_URL` points to the local Django API; the current sample facility cards are static and are not connected to the backend yet.

## Checks

```powershell
npm run lint
npm run build
```

The app includes a web manifest and a small service worker. Service-worker registration is enabled in production builds.
