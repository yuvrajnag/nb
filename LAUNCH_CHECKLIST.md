# NOVA BLAZE — Production Launch Checklist

> **Current Status: NOT READY FOR PUBLIC LAUNCH** until the manual Supabase database, Edge Function, OAuth, and credential rotation items marked `[ ]` below are executed on your live Supabase project (`wpvprxshpatmmwuliayg`).

---

## 1. Immediate Security Hygiene (REQUIRED FIRST)
- [ ] **Rotate Supabase Secret Key (`sb_secret_*`)** in Supabase Dashboard → Settings → API (previously pasted in chat).
- [ ] **Rotate PostgreSQL Database Password** in Supabase Dashboard → Settings → Database (previously pasted in chat).
- [ ] Verify `.env.local` is gitignored and **zero** secret keys exist in source code or `dist/` (verified locally: `0` matches).

## 2. Supabase Database & Storage Setup
- [ ] Apply `supabase/migrations/20261206000001_initial_schema.sql` in Supabase SQL Editor.
- [ ] Apply `supabase/migrations/20261206000002_v3_cms_tickets_security.sql` in Supabase SQL Editor.
- [ ] Apply `supabase/migrations/20261206000003_seed_verified_content.sql` in Supabase SQL Editor.
- [ ] Insert your 1–5 Super Administrator Google emails into `public.admin_registry`.
- [ ] Create Supabase Storage buckets: `media` (public read, admin write) and `contest-entries` (authenticated member upload, moderated public read).
- [ ] Enable Supabase Realtime replication on `public.brackets`, `public.spin_wheels`, `public.spin_entries`, and `public.spin_results`.

## 3. Supabase Edge Functions
- [ ] Deploy `supabase/functions/resolve-plato-link` (`supabase functions deploy resolve-plato-link`).
- [ ] Deploy `supabase/functions/zeno-verify-webhook` (`supabase functions deploy zeno-verify-webhook`) and configure `ZENO_WEBHOOK_SECRET` in Supabase Edge Function secrets.
- [ ] Verify end-to-end Plato friend-link resolution against a real account (`https://platoapp.com/link/...`).

## 4. Google OAuth & Vercel Deployment
- [ ] In Supabase Auth → Providers → Google, enable Google OAuth with your Web Client ID & Client Secret.
- [ ] In Google Cloud Console → Credentials → OAuth 2.0 Client, add `https://wpvprxshpatmmwuliayg.supabase.co/auth/v1/callback` to Authorized Redirect URIs and add your production Vercel domain to Authorized JavaScript Origins.
- [ ] Configure Vercel environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_GOOGLE_CLIENT_ID`.
- [ ] Verify CSP headers from `vercel.json` allow Supabase, Google OAuth, and `*.platocdn.com` avatars.

## 5. Automated Local Verification (Completed)
- [x] `npm run typecheck` passes with 0 errors.
- [x] `npm test` passes all V3 security, UI, Wallet privacy, Intro Gate, Connect Modal, Tickets, Account, and 19-Module Admin Studio tests.
- [x] `npm run build` succeeds cleanly with 0 exposed secrets.
