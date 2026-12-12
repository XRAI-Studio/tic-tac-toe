# Cube3 — 3D Tic-Tac-Toe

> **Status (Dec 12, 2026):** live at https://xrai-studio.github.io/tic-tac-toe/ as a backend-free static app. The FastAPI and Express backends, sign-in and Hostinger deployment described below are retired and were removed from the repo; `frontend/src/api.js` now keeps records in the browser. The notes below are the feature history.

## Original Problem Statement
Full-stack 3D Tic-Tac-Toe web application with:
- Two board modes: Classic 3x3x3 (27 cells, 49 lines) and Extended 4x4x4 (64 cells, 76 lines)
- Pass-and-play 2P and 3P local multiplayer (╳ / ⚫ / ▲ marks with distinct colors)
- Single-player vs AI with 3 difficulties (Easy / Medium / Hard)
- 3D visualization (three.js / react-three-fiber) with drag-rotate, scroll-zoom, exploded-view toggle, winning-line glow
- Auth, per-user stats, global leaderboard with filters, profile page with recent games, guest mode
- Dark/light mode, mobile responsive, Hostinger deployment docs
Tech stack: React + r3f + Tailwind, FastAPI + MongoDB, JWT/session auth.

## User Choices
- Auth: Emergent-managed Google OAuth (not JWT email/password)
- Scope: Phase 1 MVP (deferred: undo, save/resume, shareable replay, sound, Hostinger README)
- Theme: glowing blue (not purple)
- Sound: skipped

## Architecture
- Frontend: React 18 + react-three-fiber 8.x + framer-motion + Tailwind. Stored session token in localStorage; axios sends it via Authorization: Bearer.
- Backend: FastAPI + MongoDB. Collections: `users`, `user_sessions`, `games`.
- AI: game/ai.js with pickEasyMove / pickMediumMove / pickHardMove (alpha-beta, depth 4 for 3x3x3, depth 2 for 4x4x4 with move ordering).
- Winning-line generator: game/logic.js `generateLines(N)` — 49 lines for N=3, 76 for N=4.

## Implemented (2026-02-18)
- Landing page (/) with hero, quickstart, CTA
- Lobby (/lobby) — pick size (3/4) and mode (ai_easy/ai_medium/ai_hard/local_2p/local_3p)
- Play (/play) — full 3D cube, turn indicator, move log, result overlay, reset view, exploded toggle, new game
- Leaderboard (/leaderboard) — global ranking with filters (size, mode, period)
- Profile (/profile) — auth-gated stats, by-board breakdown, by-mode breakdown, recent games
- Auth via Emergent Google OAuth (session_token in localStorage)
- Seed script (/app/backend/seed.py) — 6 demo users, ~60 seeded games

**Phase 2 (2026-02-18)**
- Undo last move (local games only, disabled in AI matches)
- Auto-save + resume via /api/games/saved (lobby shows resume banner)
- Shareable replays at /replay/:id (POST /api/replays) + result-overlay share button
- Sound effects via WebAudio (click / win / draw) with mute toggle
- Light/dark theme toggle (CSS vars, persisted in localStorage)

**Phase 3 (2026-02-18)**
- Rebrand: background → pure black (#000000); accent → royal blue (#2B4FFF);
  player pieces → Blue ╳ (#2B4FFF), Red ⚫ (#FF1744), Green ▲ (#00E676)
- Fixed stale-closure bug in Play.play() causing rapid clicks to register as same player
- Hostinger VPS deployment guide (`DEPLOYMENT_HOSTINGER.md`)
- `.env.example` files for backend and frontend
- Production README

**Phase 4 (2026-02-18) — Hostinger Business compatibility**
- Full Node.js + Express + MySQL backend rewrite at `/app/backend-node/`
- Identical `/api/*` surface to the Python version (no frontend changes needed)
- MySQL schema (schema.sql), idempotent migrate.js, seed.js
- Smoke-tested against local MariaDB — all endpoints return correct JSON
- `DEPLOYMENT_HOSTINGER_BUSINESS.md` — step-by-step guide for Hostinger Business (shared) hosting using built-in Node.js + MySQL
- README now routes users to the right deploy guide based on their plan

**Phase 5 (2026-02-19) — Mobile / Tablet Optimization**
- Responsive Play HUD: corner-panels on ≥ `md` (768px), top-bar + bottom-bar + bottom-sheet drawers on mobile
- New `useIsMobile` hook (matchMedia `(max-width: 767px)`)
- Adaptive 3D camera (`ResponsiveCamera`): pulls back + widens FOV for portrait / tiny-portrait viewports
- 44px min touch targets on all buttons (WCAG / Apple HIG)
- Safe-area insets for iPhone notches / Android nav bars (`env(safe-area-inset-*)`)
- `touch-action: none` on canvas so trackball gestures don't fight page scroll
- Navbar hamburger menu for `< sm` with slide-down drawer
- Lobby resume banner stacks cleanly at 390×844
- Mobile-bottom-bar positioned at `bottom: calc(72px + env(safe-area-inset-bottom))` to clear the Made-with-Emergent badge (verified ~14px clearance)
- Desktop snapshot preserved at `/app/frontend-desktop-v1/` for later download
- Verified via testing agent iteration 6: 100% frontend pass, 15/18 backend pass (stale auth tokens only)

**Phase 5b (2026-02-19) — Polish + Hardening**
- **Animated Exploded View** — per-level groups in `CubeBoard` + `useFrame` lerp (factor 6, ~250ms transition); WinLine snaps to target positions on toggle (acceptable since rarely overlaps with the win moment)
- **Backend Parity Audit** (`/app/BACKEND_PARITY_AUDIT.md`) — Node.js backend hardened with the same `RESULT_TO_KEY` map pattern as Python; both backends now structurally immune to the `losss`-typo class of bugs
- **Deterministic Test Session Tokens** — `seed.py` now idempotently upserts three 1-year tokens (`test_session_nova`/`orion`/`zen`); `test_credentials.md` rewritten with curl examples
- Verified via testing agent iteration 7: 100% backend (13/13), 100% frontend

**Phase 5c (2026-02-19) — Native Share Sheet**
- `useShareReplay` upgraded with **Web Share API** path (mobile/PWA): tries `navigator.share()` first with outcome-tailored title/text/url, falls back to clipboard on desktop or unsupported browsers, silent no-op on user-cancel (AbortError)
- Outcome-aware share copy: win = "Just won a 3×3×3 3D Tic-Tac-Toe match in 12 moves! 🎯", loss/draw variants too
- New `shared` state surfaces "Shared!" feedback on the result-overlay button
- Architectural comment added in `api.js` explaining the localStorage+httpOnly-cookie auth fallback strategy (prevents future devs from removing the Bearer fallback and breaking Safari ITP users)

**Phase 6 (2026-02-19) — Social/Shareability (final pre-deployment)**
- **OG/Twitter Card Link Unfurl** — server-rendered SVG cards (1200×630) at `/api/og/replay/{id}.svg` showing the final board state across all 3 levels with X/O/triangle marks colored by player + branded header + "Wins by Player" badge. `/api/share/{id}` returns crawler-friendly HTML with full Open Graph + Twitter Card meta tags + 0s `<meta http-equiv="refresh">` to the SPA route. `useShareReplay` now generates `/api/share/:id` URLs so Twitter, WhatsApp, Discord, Slack, iMessage all render rich preview cards instead of plain links.
- **Daily Cube** — Wordle-style daily challenge: deterministic seed (md5 of UTC date) selects 1 human + 1 AI starting move from preset arrays. Single attempt per user per day, scored by moves-to-win (lower = better). New `/daily` page with today's challenge card + leaderboard sorted by (won DESC, moves ASC, created_at ASC). Daily banner on Lobby (`Cube3 #N · Today's Challenge`). Navbar entries (desktop + mobile drawer). Wordle-style emoji result string for sharing: `Cube3 #77 — 7/9 ⭐⭐\n🟦⬛🟥\n⬛🟦⬛\n🟥⬛🟦`
- **`usePresetOpening` hook** — new in `persistenceHooks.js`; injects daily preset moves as initial board state to avoid race with the AI auto-turn effect
- New endpoints: `/api/og/replay/{id}.svg`, `/api/share/{id}`, `/api/daily/today`, `/api/daily/submit`, `/api/daily/leaderboard`, `/api/daily/me`
- Verified via testing agent iteration 8: 100% backend (15/15), 100% frontend

## Prioritized Backlog (Phase 2)
- [P0] Undo last move (local games only)
- [P0] Save / resume unfinished games tied to account
- [P1] Shareable game result (replay link)
- [P1] Sound effects with toggle
- [P1] Screenshot/share of final board
- [P2] Light-mode theme (currently dark only)
- [P2] Hostinger deployment README + `.env.example`
- [P2] Mobile touch tuning for camera rotation

## Next Action Items
1. Phase 2 features from backlog above
2. Add light/dark theme toggle  
3. Production deployment docs (Hostinger)
