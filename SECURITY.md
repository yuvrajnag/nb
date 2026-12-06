# NOVA BLAZE — Security Architecture (V3)

## 1. Mandatory Credential Rotation Notice
> **WARNING:** A Supabase secret key (`sb_secret_*`) and database password were previously pasted into chat. Rotate BOTH immediately in the Supabase Dashboard before launching publicly. Neither secret was written into source code, git history, `.env.local`, or browser build output.

## 2. Authentication & Privacy Boundaries
- **PKCE Google OAuth Only:** Browser uses `@supabase/supabase-js` with PKCE flow and publishable key only. No client-side fake login fallback exists in production.
- **Zero Google PII Exposure:** New sign-ins default to `public_display_name = 'UNKNOWN'`, role `WATCHER`, `level = null` (`LVL ∞`), `0` Coins, `0` Pips. Google name, email, and avatar are never copied into public profile tables.
- **Wallet Privacy by Default:** `WalletSection` initializes masked (`hidden = true`) with a crossed-out eye toggle (`Show balances` / `Hide balances`), masking Pips, Coins, Pending, and Delivered balances and automatically re-masking on account change or sign-out.

## 3. Identity Trust Tiers (`UNLINKED` vs `LINKED` vs `VERIFIED`)
- **`UNLINKED` (Watcher):** Read-only exploration; gated from member tools via `requireMemberAccess()` (opens single-screen `CONNECT PLATO` modal).
- **`LINKED` (Ordinary Member):** Resolved via SSRF-hardened `resolve-plato-link` Edge Function (strict `https://platoapp.com/link/...` allowlist, same-host redirect enforcement, private-IP blocking). Grants ordinary member participation (`is_linked_member()`), **never** falsely elevates to `VERIFIED`.
- **`VERIFIED` (Official Ownership Proof):** Achieved solely via server-verified `zeno-verify-webhook` (HMAC-SHA256 signature verification, 120-second timestamp replay window, atomic challenge consumption) or audited staff manual verification. Required for official Prize Claims.

## 4. Database Defense-in-Depth (`20261206000001` & `20261206000002`)
- **Default-Deny RLS:** Enabled on every table in `public`.
- **Column-Level Privilege Lockdown on `profiles`:** `REVOKE UPDATE ON public.profiles FROM anon, authenticated; GRANT UPDATE (frame_template_id) ON public.profiles TO authenticated;` — members cannot tamper with `xp`, `level`, `rank_title`, `link_status`, or `is_suspended`.
- **5-Super-Admin Registry (`public.admin_registry`):** Trigger-enforced hard limit of 5 active Super Admins and protection against revoking/deleting the last active admin. Checked server-side via `public.is_super_admin()` independently of Plato link status. Public `staff_directory` cards grant zero admin permissions.
- **Ownership & Anti-Enumeration on Shared Resources:** `reserve_shared_slug()` verifies caller owns the underlying bracket/spin wheel and is a linked member; broad `SELECT` policies never expose unlisted rows, while `resolve_shared_resource(p_slug)` safely resolves exact slugs for anonymous spectators without leaking owner PII.
- **Private Tickets & Internal Notes:** `tickets` and `ticket_messages` are strictly visible to the ticket owner and Super Admins; `ticket_internal_notes` is readable and writable by Super Admins only.
- **Strict CSP & Security Headers:** Configured in `vercel.json` (`default-src 'self'`, `https://*.supabase.co`, `https://*.platocdn.com`, `object-src 'none'`, `frame-ancestors 'none'`).
