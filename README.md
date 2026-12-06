# NOVA BLAZE — Plato Gaming Community Platform

Production-ready frontend, Supabase PostgreSQL schema, Edge Function contracts, and security architecture for **NOVA BLAZE** (powered by Zeno 2.0).

## Quick Start

```bash
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_GOOGLE_CLIENT_ID
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run typecheck` — Run strict TypeScript check (`tsc -b --noEmit`)
- `npm test` — Run Vitest unit & security test suite
- `npm run build` — TypeScript + Vite production build (`dist/`)
- `node scripts/import-dice-winners.mjs` — Preview idempotent historical winner SQL import

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Frontend, Supabase Auth PKCE, Realtime, and Edge Function architecture
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Relational schema, RLS policies, and transactional RPCs
- [SECURITY.md](./SECURITY.md) — Threat model, SSRF/OAuth/RLS controls, and secret rotation checklist
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Supabase migration, Google OAuth, Vercel hosting, and rollback runbook
- [TEST_REPORT.md](./TEST_REPORT.md) — Automated verification coverage
- [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) — Honest status of completed items vs external config blockers
