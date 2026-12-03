# Nova Blaze — Plato Gaming Community

Responsive React + TypeScript + Vite web application for the Nova Blaze Plato Gaming Community, powered by Zeno 2.0 AI Bot.

## Stack

- **Phase 1 (Current)**: React 18, TypeScript, Vite, React Router v6, plain CSS Modules + CSS custom properties, self-hosted `Orbitron` & `Rajdhani` fonts (`@fontsource/orbitron`, `@fontsource/rajdhani`), single `ArenaService` data boundary (`src/services/arenaService.ts`) backed by mock seed data.
- **Phase 2 (Planned)**: Spring Boot + PostgreSQL backend replacing `MockArenaService` without UI changes.
- **Phase 3 (Planned)**: Challonge API integration (server-side key) and production deployment.

## Run Steps

```bash
# Install dependencies
npm install

# Start local development server (http://localhost:5173)
npm run dev

# Type check
npm run typecheck

# Run unit & interaction tests
npm run test

# Production build
npm run build

# Preview production build (http://localhost:4173)
npm run preview

# Capture responsive verification screenshots (requires built dist/)
npm run shots
```

## Layout Rules

- **Desktop** (`width >= 1024px` and landscape): Fixed sci-fi viewport border, header inside the frame (brand logo, navigation tabs, compact profile badge top-right with no players count), and inner scrollable content.
- **Phone** (all other viewports): Fixed sci-fi top bezel header (brand logo, players-joined counter, tabs), scrollable middle column, and fixed bottom profile HUD panel.

## Routes

- `/` — Home (Banner carousel, About Us, Events, Latest Updates, Leaderboard, FAQ, Quick Links with Plato GC / Instagram / Discord / Leaderboard / Rules / Support)
- `/tournaments` — Tournaments (Current Tournament, Events with filters, Bracket preview, Nova Blaze Vault Wallet with claim tickets, Winners & Claims with ticket generator, Spin & Win preview, Profile Contest preview, Frame Creation)
- `/bracket` — Interactive Bracket Builder (Single Elimination, Best of 3, Round Robin, 4/8/16 sizes with auto-BYEs, mobile round tabs, undo, copy results for Plato)
- `/spin` — Custom Name Picker Spin Wheel (Add/bulk-paste/shuffle names, Single-Time Winner vs Repeat Winners, physics deceleration with live peg sounds, winner history)
- `/contest` — Profile Contest Feed (Upload Plato profile image, view own submission, browse & vote on all submissions, Dual Judge + Community Winners)
- `/zeno` — Zeno 2.0 Bot Hub (Banner, About Zeno 2.0, Commands & On Hold filter/search, Game Grid, 15 Native Plato Stickers, Core Systems, XP Rank Tiers & System Status)
- `/about` — About Us (opened from Home's `LEARN MORE` button: Nova Blaze story, 3 pillars, 20-member Staff hierarchy across 6 tiers, and interactive Staff / Sponsor / Suggestions / Support & Report forms)
- `/leaderboard` — Monthly Leaderboard (Zeno 2.0 live XP rankings, Top 3 podium, tier filter, player search, and 7 XP Rank Tiers)
- `/rules` — Group Rules (Plato GC etiquette, Zeno 2.0 Sentinel 5-warn Chat Jail & `/bail`, and Tournament & Prize Claim rules)

## Seed Data Notice

Sample player names, team names, points, coins, votes, tournament placeholders, and profile stats are mock seed data in `src/data/seedData.ts`. Nova Blaze community info, staff directory (`src/data/aboutData.ts`), and Zeno 2.0 bot catalog (`src/data/zenoData.ts`) reflect the live Plato group.
