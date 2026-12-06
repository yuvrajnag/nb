# NOVA BLAZE — Security Architecture & Controls

> No web application can be described as "hack-proof." NOVA BLAZE applies defense-in-depth controls aligned with OWASP ASVS / Top 10 guidance.

## Key Security Controls
1. **Authentication & Privacy**:
   - Supabase Auth Google OAuth with PKCE (`flowType: 'pkce'`); open-redirect prevention anchored to `window.location.origin`.
   - Arbitrary `localStorage` identity hydration is prohibited.
   - Google display names, emails, and profile pictures are never exposed in public profiles.
2. **Authorization & RBAC**:
   - Default-deny RLS enabled on all 31 PostgreSQL tables.
   - Privileged roles (`MODERATOR`, `ADMIN`, `DEV`, `OWNER`, `FOUNDER`) can only be assigned by accounts holding `roles:manage`; staff directory display data grants zero permissions.
   - Production role-preview switching has been removed.
3. **Plato Verification & SSRF Prevention**:
   - `validatePlatoProfileUrl` (frontend + `resolve-plato-link` Edge Function) enforces `https:` only, exact allowlist (`platoapp.com`, `www.platoapp.com`, `plato.app`, `m.platoapp.com`), blocks private/loopback/metadata IPs, forbids credentials/custom ports, and disables redirects (`redirect: 'error'`).
   - Ownership proof requires single-use expiring `/verify <challenge>` challenges verified via HMAC-SHA256 + 120s replay window in `zeno-verify-webhook`.
4. **Wallet, Claims & Spin Integrity**:
   - Client-side `forcedIndex` spin manipulation removed; authoritative spins execute server-side via `pgcrypto` CSPRNG.
   - Claim requests accept only `entitlement_id` + `idempotency_key`; creating a ticket sets `CLAIM_REQUESTED` and never self-delivers credits.
5. **Transport, Headers & Secrets**:
   - Strict CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` configured in `vercel.json`.
   - Zero service-role keys, database passwords, or Google client secrets in frontend code or `dist/` (verified in `.github/workflows/ci.yml`).
   - **Action Required**: Rotate any Supabase secret key or database password that was ever shared in chat or logs immediately in Supabase Project Settings.
