# NOVA BLAZE — Deployment & Operations Runbook

## 1. Rotate Exposed Secrets First
If a Supabase secret key (`sb_secret_*`) or PostgreSQL database password was shared in chat:
1. Rotate the secret key in **Supabase → Project Settings → API Keys**.
2. Reset the database password in **Supabase → Project Settings → Database**.

## 2. Apply Database Migrations
1. Open **Supabase → SQL Editor** (or use Supabase CLI: `supabase db push`).
2. Run [`supabase/migrations/20261206000001_initial_schema.sql`](./supabase/migrations/20261206000001_initial_schema.sql).
3. Deploy Edge Functions and set server-only secrets:
   ```bash
   supabase secrets set ZENO_WEBHOOK_HMAC_SECRET=<random-32-byte-hex>
   supabase functions deploy resolve-plato-link
   supabase functions deploy zeno-verify-webhook
   ```

## 3. Configure Google OAuth in Supabase & Google Cloud
1. In **Supabase → Authentication → Providers → Google**: enable Google, paste your Google Client ID and Google Client Secret.
2. Copy Supabase's callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) into **Google Cloud Console → OAuth Client → Authorized redirect URIs**.
3. In **Supabase → Authentication → URL Configuration**: set Site URL and Redirect URLs to your staging & production domains (e.g., `https://your-domain.vercel.app/`).

## 4. Hosting (Vercel)
Set public environment variables in Vercel Project Settings:
- `VITE_SUPABASE_URL=https://<project-ref>.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>`
- `VITE_GOOGLE_CLIENT_ID=<your-google-web-client-id>`

`vercel.json` automatically configures SPA rewrites and security headers.

## 5. Backups & Rollback
- Enable Point-in-Time Recovery (PITR) or daily automated backups in Supabase.
- Roll back frontend deployments instantaneously via Vercel Deployments; roll back schema changes using forward-fix SQL migrations.
