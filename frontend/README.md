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

## Deploy to Vercel

The repository root is configured for Vercel. Import the repository and keep **Root Directory** at the repository root; Vercel will install and build the app from `frontend/`.

`NEXT_PUBLIC_USE_MOCKS=true` is configured in `vercel.json`, so the deployed demo works without a backend. For a real API deployment, set these environment variables in the Vercel project:

- `NEXT_PUBLIC_USE_MOCKS=false`
- `NEXT_PUBLIC_API_URL=https://your-api.example.com`

Vercel may require a CORS configuration on the API for the deployed frontend domain.
