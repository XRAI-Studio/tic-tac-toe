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

/** Where to stand the board when AR starts: in front of the player, facing them. Looking
 *  straight up or down still gives a usable direction. */
export function placeInFront(eye, look) {
  const flat = Math.hypot(look.x, look.z);
  const dir = flat > 0.05 ? { x: look.x / flat, z: look.z / flat } : { x: 0, z: -1 };
  return {
    x: eye.x + dir.x * VIEW_DISTANCE,
    y: Math.max(eye.y - BELOW_EYES, LOWEST_FOOT),
    z: eye.z + dir.z * VIEW_DISTANCE,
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
