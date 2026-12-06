# NOVA BLAZE — Deployment Runbook (V3)

## 1. Environment Variables
Create `.env.local` locally (gitignored) and configure identical **public** variables in Vercel Project Settings:
```bash
VITE_SUPABASE_URL=https://wpvprxshpatmmwuliayg.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your_supabase_publishable_key>
VITE_GOOGLE_CLIENT_ID=<your_google_oauth_web_client_id>
```
> **NEVER** place `sb_secret_*`, `SUPABASE_SERVICE_ROLE_KEY`, or your PostgreSQL password in `.env*`, client code, or Vercel `VITE_*` variables.

## 2. Database Migrations (Supabase SQL Editor)
Execute in order:
1. `supabase/migrations/20261206000001_initial_schema.sql`
2. `supabase/migrations/20261206000002_v3_cms_tickets_security.sql`
3. `supabase/migrations/20261206000003_seed_verified_content.sql`

Then bootstrap your 1–5 Super Administrators in `public.admin_registry` (see [ADMIN_GUIDE.md](ADMIN_GUIDE.md)).

## 3. Deploy Supabase Edge Functions
```bash
supabase login
supabase link --project-ref wpvprxshpatmmwuliayg
supabase secrets set ZENO_WEBHOOK_SECRET="<strong-random-32-byte-secret>"
supabase functions deploy resolve-plato-link
supabase functions deploy zeno-verify-webhook
```

## 4. Configure Google OAuth
1. Google Cloud Console → OAuth 2.0 Web Client:
   - Authorized Redirect URI: `https://wpvprxshpatmmwuliayg.supabase.co/auth/v1/callback`
   - Authorized JavaScript Origins: `https://<your-vercel-domain>` and `http://localhost:5173`
2. Supabase Dashboard → Authentication → Providers → Google:
   - Enable Google provider and save Client ID + Client Secret.
3. Supabase Dashboard → Authentication → URL Configuration:
   - Set Site URL to your production Vercel URL and add Redirect URLs.

## 5. Build & Deploy Frontend
```bash
npm ci
npm run typecheck
npm test
npm run build
```
Push to `main` (Vercel auto-deploys using `vercel.json` SPA rewrites and strict CSP security headers).
