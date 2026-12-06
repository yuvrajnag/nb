# NOVA BLAZE — No-Code Admin Studio Guide

This guide explains how the **5 authorized Super Administrators** operate NOVA BLAZE entirely from the built-in **Admin Studio (`/admin`)** without editing code or redeploying.

---

## 1. Accessing Admin Studio

1. Sign in with Google using one of the up to **5 Super Admin** emails registered in `public.admin_registry`.
2. Admin access is verified server-side via `public.is_super_admin()` and works **independently of whether your account has linked a Plato friend link**.
3. Once authenticated as an Admin, you will see:
   - **`ADMIN STUDIO`** in the desktop navigation bar.
   - **`EDIT PAGE`** next to your account button on any page (jumps straight into the Visual Website Editor for that page).

> Ordinary Watchers, Members, and public Staff Directory cards **cannot** access `/admin` (they receive a `403 ACCESS DENIED` page and are blocked at the PostgreSQL RLS layer).

---

## 2. The 19 Studio Modules

| # | Module | Purpose |
|---|--------|---------|
| 1 | **Overview** | Live DB counts (`profiles`, linked members, events, contests, open tickets, brackets, spin wheels, audit logs) + recent activity trail. |
| 2 | **Website Editor** | Edit page headings, eyebrows, subheadlines, body copy, CTAs, hero banners, and section visibility with live Desktop/Mobile preview, Draft/Publish workflow, optimistic concurrency locking, and Revision History restore. |
| 3 | **Events** | Full Create / Edit / Duplicate / Publish Live / Archive workflow for tournaments and birthday events. |
| 4 | **Creative Contests** | Create contests, open/close submissions, hide violating entries, and assign an explicit official **Judge Pick** (no automatic fallback winner). |
| 5 | **Winners & Rewards** | Publish individual or CSV bulk-imported winners and issue `reward_entitlements` strictly in their exact winning currency (`PIPS` or `COINS` — never double-crediting Coin equivalents). |
| 6 | **Ticket Center** | Filter all 9 ticket categories (`OPEN`, `IN_REVIEW`, `AWAITING_USER`, `AWAITING_STAFF`, `RESOLVED`, `CLOSED`), send member-visible staff replies, record **admin-only internal notes** (invisible to members), and enable/disable categories via the No-Code Ticket Builder. |
| 7 | **Members** | Search accounts by handle/status/UUID and inspect account link status (`UNLINKED`, `LINKED`, `VERIFIED`, `SUSPENDED`). |
| 8 | **Brackets** | Inspect, moderate, and archive published community brackets. |
| 9 | **Spin Wheels** | Inspect, moderate, and archive published community spin wheels. |
| 10 | **Media Library** | Upload validated PNG/JPG/WEBP assets (up to 10 MB) to Supabase Storage (`media` bucket) with category tags and accessibility alt text. |
| 11 | **Frame Studio** | Add, reorder, enable, or disable `1254×1254` PNG/WEBP avatar frame templates. |
| 12 | **Zeno Management** | Create and activate Zeno leaderboard seasons and monitor sync timestamps. |
| 13 | **Staff & Sponsors** | Add/hide public Staff and Sponsor cards on the About page (cosmetic display only; strictly separate from Admin Studio authorization). |
| 14 | **Announcements** | Create, pin, publish, or hide sitewide/news/tournament/maintenance announcements. |
| 15 | **Appearance** | Adjust approved CSS color tokens with instant preview and one-click **Reset to Original NOVA BLAZE Theme**. |
| 16 | **Site Settings** | Toggle backend `feature_flags` (account linking, event registration, brackets, spins, contests, voting, forms, prize claims) and manage HTTPS-only `external_links`. |
| 17 | **Analytics** | Inspect real database metrics and `analytics_events` (zero fake online counters). |
| 18 | **Activity & Audit Logs** | Searchable append-only `audit_logs` trail of administrative actions. |
| 19 | **Security** | Review the 5-Super-Admin SQL onboarding template and active defense-in-depth controls. |

---

## 3. Adding or Rotating Super Administrators (Max 5)

Run the following SQL in the **Supabase SQL Editor** (database triggers strictly enforce a maximum of 5 active Super Admins and block revoking the last active admin):

```sql
insert into public.admin_registry (authorized_email_lower, label) values
  ('founder@yourdomain.com', 'Founder'),
  ('admin2@yourdomain.com', 'Co-Owner')
on conflict (authorized_email_lower) do update
  set is_active = true, revoked_at = null;
```
