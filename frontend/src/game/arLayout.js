// Sizes and placement for the AR version, in metres, kept as plain maths so it can be tested.
import { boardSpec, levelY, traySize } from "./boardLayout";

/** Metres per board unit: squares come out about 9 cm wide, with the levels far enough
 *  apart to reach a hand between them. */
export const AR_SCALE = { 3: 0.07, 4: 0.075 };

const VIEW_DISTANCE = 0.55;   // within arm's reach
const BELOW_EYES = 0.55;      // the board's foot, so its middle sits just below eye line
const LOWEST_FOOT = 0.35;
const SNAP_RANGE = 0.2;

export function arMetrics(N) {
  const scale = AR_SCALE[N] || AR_SCALE[3];
  return {
    scale,
    square: boardSpec(N).step * scale,
    width: traySize(N) * scale,
    levelGap: (levelY(N, 1, 1) - levelY(N, 0, 1)) * scale,
    height: (levelY(N, N - 1, 1) - levelY(N, 0, 1)) * scale,
  };
}

const BAR_LIFT = 0.05;       // squares this far above whatever the board stands on
const BAR_GAP = 0.075;       // from the edge of the squares to the light bar
const PANEL_GAP = 0.095;     // from the bar to the panel

/** Room for a board look: how far the squares are lifted so that the frame's foot stands on the
 *  table, where the light bar and the panel go so that they are clear of it, and how much
 *  further away to start so that the panel is no closer to the player's face.
 *  frame: an entry of boardLooks.js. The plain board gets the numbers it always had. */
export function arStand(N, { foot, reach }) {
  const { scale, width } = arMetrics(N);
  const lift = Math.max(BAR_LIFT, foot * scale + 0.012);
  const gap = Math.max(BAR_GAP, reach * scale + 0.03);
  const bar = width / 2 + gap;
  return { lift, bar, panel: bar + PANEL_GAP, back: gap - BAR_GAP, drop: lift - BAR_LIFT };
}

/** Where to stand the board when AR starts: in front of the player, facing them. Looking
 *  straight up or down still gives a usable direction. `back` and `drop` come from arStand. */
export function placeInFront(eye, look, { back = 0, drop = 0 } = {}) {
  const flat = Math.hypot(look.x, look.z);
  const dir = flat > 0.05 ? { x: look.x / flat, z: look.z / flat } : { x: 0, z: -1 };
  return {
    x: eye.x + dir.x * (VIEW_DISTANCE + back),
    y: Math.max(eye.y - BELOW_EYES - drop, LOWEST_FOOT),
    z: eye.z + dir.z * (VIEW_DISTANCE + back),
    turn: Math.atan2(-dir.x, -dir.z),
  };
}

/** Is a point inside a floor-plan outline? Standard ray-crossing test. */
export function insideOutline(x, z, outline) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i];
    const b = outline[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

/** Height of the nearest real surface to rest on when the board is let go, or null to leave
 *  it floating. surfaces: [{ y, outline: [{x, z}, …] }] in room coordinates. */
export function surfaceUnder(foot, surfaces) {
  let best = null;
  for (const { y, outline } of surfaces) {
    const away = Math.abs(foot.y - y);
    if (away > SNAP_RANGE || !insideOutline(foot.x, foot.z, outline)) continue;
    if (best === null || away < Math.abs(foot.y - best)) best = y;
  }
  return best;
}
