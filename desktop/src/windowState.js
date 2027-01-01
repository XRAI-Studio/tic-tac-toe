// Remembers the window's size, place and full-screen setting between runs.
const fs = require("fs");

// The game's side panels need this much room. In a shorter window everything is drawn smaller.
const FULL_SIZE_HEIGHT = 770;
const SMALLEST_ZOOM = 0.6;
const FIRST_RUN = { width: 1280, height: 800, maximized: true, fullscreen: false };

function overlaps(a, b) {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w >= 200 && h >= 100;
}

/** Saved settings, or the first-run ones. A place that is on no current screen is dropped,
 *  so the window can't open out of sight after a monitor is unplugged. */
function loadState(file, screens) {
  let saved;
  try {
    saved = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return { ...FIRST_RUN };
  }
  const size = [saved?.width, saved?.height];
  if (!size.every((n) => Number.isFinite(n) && n >= 200 && n <= 20000)) return { ...FIRST_RUN };
  const state = {
    width: saved.width,
    height: saved.height,
    maximized: !!saved.maximized,
    fullscreen: !!saved.fullscreen,
  };
  if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    const place = { x: saved.x, y: saved.y, width: saved.width, height: saved.height };
    if (screens.some((s) => overlaps(place, s))) Object.assign(state, { x: saved.x, y: saved.y });
  }
  return state;
}

/** Trims a size to the screen it will open on, for small laptops and unplugged monitors. */
function fitTo(screen, { width, height }) {
  return { width: Math.min(width, screen.width), height: Math.min(height, screen.height) };
}

/** How large to draw the game in a window whose inside is `height` tall. */
function zoomFor(height) {
  return Math.min(1, Math.max(SMALLEST_ZOOM, height / FULL_SIZE_HEIGHT));
}

function saveState(file, win, maximized) {
  try {
    fs.writeFileSync(file, JSON.stringify({
      ...win.getNormalBounds(),
      maximized,
      fullscreen: win.isFullScreen(),
    }));
  } catch {
    /* A window that forgets its size is not worth stopping the game for. */
  }
}

module.exports = { FIRST_RUN, fitTo, loadState, saveState, zoomFor };
