# Cube3 — 3D Tic-Tac-Toe

A 3D tic-tac-toe game that runs entirely in the browser. Play it at
<https://xrai-studio.github.io/tic-tac-toe/>.

- **Boards**: Classic 3×3×3 (27 cells, 49 winning lines) and Extended 4×4×4 (64 cells, 76 lines)
- **Modes**: pass-and-play for 2 or 3 players, or an AI opponent (Easy, Medium, Hard with alpha-beta pruning)
- **3D**: react-three-fiber canvas with drag-rotate and scroll-zoom. Each level is its own see-through tray with a colour and an L-number, pieces lie on their squares, and pointing at a square names it ("Level 2 · Row 1 · Col 3") and lights its row, column and stack
- **Level map**: every level drawn flat beside the board, for a sure answer whichever way the board is turned
- **Extras**: undo (local games), auto-save and resume, Daily Cube challenge, shareable replays, sound effects, dark and light themes

## No backend

The app started as a full-stack project (FastAPI and Express backends with sign-in). That
backend is retired. `frontend/src/api.js` keeps the same API surface but stores your games,
records, daily results and saved game in this browser's localStorage, and encodes a replay
into its share link, so a shared link opens on any device with no server.

## Folder layout
```
frontend/              React 18 + react-three-fiber app (Create React App + craco)
frontend-desktop-v1/   snapshot of the earlier desktop layout, kept for reference only; it
                       still calls the removed backend and does not run on its own
memory/PRD.md          product notes and feature history
macscott.json          listing for the MacScott apps catalog
```

## Local development
```bash
cd frontend
npm ci
npm start          # http://localhost:3000/tic-tac-toe
npm test           # board layout checks
```

## Build and deploy
```bash
cd frontend
npm run build      # static site in frontend/build/
```

`.github/workflows/deploy.yml` builds every pull request. On a push to `main` it also
publishes `frontend/build/` to the `gh-pages` branch, which GitHub Pages serves (Settings,
Pages, "Deploy from a branch", branch `gh-pages`). The app uses a hash router and the
`/tic-tac-toe` base path from `frontend/package.json`, so it needs no server rewrites.

## Routes
| Route          | Description                                    |
|----------------|------------------------------------------------|
| `#/`           | Landing page                                   |
| `#/lobby`      | Pick board size and mode, start or resume      |
| `#/play`       | Active match                                   |
| `#/daily`      | Daily Cube challenge                           |
| `#/leaderboard`| Records kept on this device                    |
| `#/profile`    | Stats and recent games on this device          |
| `#/replay/...` | Auto-playing replay from a share link          |
