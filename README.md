# Cube3 — 3D Tic-Tac-Toe

A 3D tic-tac-toe game that runs entirely in the browser. Play it at
<https://xrai-studio.github.io/tic-tac-toe/>.

- **Boards**: Classic 3×3×3 (27 cells, 49 winning lines) and Extended 4×4×4 (64 cells, 76 lines)
- **Modes**: pass-and-play for 2 or 3 players, or an AI opponent (Easy, Medium, Hard with alpha-beta pruning)
- **3D**: react-three-fiber canvas with drag-rotate and scroll-zoom. Each level is its own see-through tray with a colour and an L-number, pieces (a spiky star, an orb and, for a third player, a pyramid) stand on their squares, and pointing at a square names it ("Level 2 · Row 1 · Col 3") and lights its row, column and stack
- **Level map**: every level drawn flat beside the board, for a sure answer whichever way the board is turned
- **Board looks**: the plain board, a lashed bamboo frame, a rusty jail cage or a space station, each with its own star, orb and pyramid. Walls sink out of the way on your side, and a look changes only the dressing, never the game
- **AR on Meta Quest**: open the game in the headset's own browser, start a match and press "Play in AR". The board stands in your real room at table size
- **Undo**: a large button beside the board, in AR, or Ctrl+Z. Against the computer it takes back your move and its reply, and it also works after a game has ended. The Daily Cube has no undo, because it is scored on moves
- **Extras**: auto-save and resume, Daily Cube challenge, shareable replays, sound effects, dark and light themes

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

## Playing in AR
AR uses WebXR, the browser's standard way to reach a headset's cameras, hand tracking and room
map, so there is no app to install and it is the same game with the same rules and AI.

| To do this | With your hands | With controllers |
|---|---|---|
| Place a piece | Pinch inside a square, or point at it and pinch | Point at it and pull the trigger |
| Take a move back | Pinch the big Undo button | Undo button, or A or X |
| Move the board | Pinch the light bar in front and move your hand. Near a table it settles on the top, if the headset has mapped the room | Hold the trigger on the light bar |
| Turn it | Turn your hand while holding the bar | Thumbstick left or right |
| Resize it | Pinch the bar with both hands and spread them | Smaller and Bigger buttons, thumbstick up or down, or the bar with both triggers |
| Bring it back in front of you | Hold the Meta button to re-centre | The same |

The "Play in AR" button shows only where the browser reports AR support. AR needs https, or
`localhost`. The code is in `frontend/src/components/ar/`, and is downloaded only on such devices.

## Board looks
A look is a frame round the levels, some life around it and a set of pieces. The squares, the
level colours and the rules are the same in all of them, and the choice is kept on the device.

- `frontend/src/game/boardLooks.js`: the list of looks with their names and sizes
- `frontend/src/looks/`: the art, one file for each look, drawn in code and downloaded only when
  a look is chosen
- `frontend/src/looks/kit.js`: how it stays light. A length of bamboo or a bar is stored once,
  and each copy is only a place, a size and a colour. Swaying is done by the graphics chip, so
  nothing is rebuilt while it moves. `looks.test.js` holds each look to a size limit
- `frontend/src/components/board/LookLayer.jsx`: puts the chosen look on the board, on the flat
  page and in AR. In AR it leaves the painted background out, and the board stands a little
  higher so that the frame's foot rests on the table

If the device asks for reduced motion, the looks stand still.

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
