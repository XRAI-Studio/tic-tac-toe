# Cube3 for Windows

The web game in its own window, made to be sold or given away on Steam. It is the same game:
this folder takes the build of `../frontend`, adds the fonts it would otherwise fetch from
Google, and puts both inside a small Windows program (Electron, which carries its own copy of
the browser engine). Nothing is downloaded while playing, so it works offline.

| Part | What it does |
|---|---|
| `src/main.js` | Opens the window, serves the game's files, blocks the internet |
| `src/preload.js` | Lets the game's own buttons quit and switch to full screen |
| `scripts/prepare.js` | Collects the built game, fonts and licences in `stage/` |
| `scripts/package.js` | Makes the finished program in `out/Cube3-win32-x64/` |
| `test/smoke.js` | Opens the finished program and plays it |
| `steam/` | Upload settings, store page text and pictures |

## Build it on Windows
```bash
cd frontend
npm ci
set PUBLIC_URL=/&& npm run build
cd ../desktop
npm ci
npm run package
```

`.github/workflows/desktop.yml` does the same on every pull request, plays the result on a
Windows machine, and keeps the program as the download `Cube3-windows` on the run's page.

## Good to know
- F11 or Alt+Enter switches full screen.
- Records and saved games live in `%APPDATA%\Cube3` and stay when the game is updated.
- The address `app://cube3` must never change: saved games are stored under it.
- Shared replay links point at the web game, because that is what opens on other computers.
- The build stops if a package's licence hasn't been read and allowed (`scripts/notices.js`), and
  ships every licence text in `THIRD-PARTY-NOTICES.txt`.
- The headset mode is off here. It belongs to the web and Meta versions.
- There is no Steam SDK inside, so no achievements or cloud saves. Steam installs, updates and
  launches the game without it.
