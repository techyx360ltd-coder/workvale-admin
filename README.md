# WorkVale Admin

Platform Super Admin app (Next.js App Router).

## Setup

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Runs on [http://localhost:3001](http://localhost:3001) when started with `npm run dev -- -p 3001` (recommended so it does not collide with the Nest API on `3000`).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |

## Auth

Login UI posts to `NEXT_PUBLIC_API_BASE_URL/auth/login` (default `http://localhost:3000/api/v1`).
