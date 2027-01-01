// Where everything on the 3D board sits, as plain numbers (no three.js, no React), so the
// flat page and the AR version draw the same board and the maths can be tested on its own.
//
// Axes: x = column (C1 on the left), y = level (L1 at the bottom), z = row (R1 at the back).
import { cellNotation } from "./logic";

export const TILE_THICKNESS = 0.05;

const BOARD_SPECS = {
  3: { step: 1.35, tile: 1.2, spread: 1.2, mark: 0.36 },
  4: { step: 1.1,  tile: 0.98, spread: 1.0, mark: 0.29 },
};

/** Tint of each level, bottom to top. They avoid the three player colours, and every level
 *  also carries its L-number, so colour is never the only clue. */
export const LEVEL_TINTS = {
  dark:  ["#FFB020", "#38D6FF", "#F1F5F9", "#E4F222"],
  light: ["#B45309", "#0369A1", "#334155", "#4D7C0F"],
};

export function boardSpec(N) {
  return BOARD_SPECS[N] || BOARD_SPECS[3];
}

/** Centre of a cell's tile inside its own level (y is handled by levelY). */
export function tileCenter(N, row, col) {
  const { step } = boardSpec(N);
  const origin = -((N - 1) * step) / 2;
  return { x: origin + col * step, z: origin + row * step };
}

/** Height of a level. `spreadAmount` runs from 0 (stacked) to 1 (levels pulled apart).
 *  anchor "center" keeps the cube's middle at y=0; "bottom" keeps level 1 at y=0. */
export function levelY(N, level, spreadAmount, anchor = "center") {
  const { step, spread } = boardSpec(N);
  const gap = step + spread * spreadAmount;
  const from = anchor === "bottom" ? 0 : (N - 1) / 2;
  return (level - from) * gap;
}

/** Ink for text on a level's tint. */
export const LEVEL_INK = { dark: "#05050A", light: "#FFFFFF" };

/** Full width/depth of a level's tray, edge to edge. */
export function traySize(N) {
  return N * boardSpec(N).step;
}

/** Marks stand on their tile like pieces on a table: this is the middle of a mark. */
export function markCenterY(N) {
  return TILE_THICKNESS / 2 + boardSpec(N).mark;
}

/** "Level 2 · Row 1 · Col 3" */
export function cellName(N, flat) {
  const { l, r, c } = cellNotation(N, flat);
  return `Level ${l + 1} · Row ${r + 1} · Col ${c + 1}`;
}

/** How a tile relates to the one being pointed at: the tile itself, one straight above or
 *  below it, one in the same row or column of its level, or nothing. */
export function guideFor(N, flat, target) {
  if (target === null || target === undefined) return null;
  if (flat === target) return "target";
  const a = cellNotation(N, flat);
  const b = cellNotation(N, target);
  if (a.r === b.r && a.c === b.c) return "stack";
  if (a.l === b.l && (a.r === b.r || a.c === b.c)) return "cross";
  return null;
}

/** How far away the player may zoom: far enough that every window and look fits. */
export const ZOOM_LIMIT = 60;

/**
 * Camera distance and lens that fit the spread-out board, labels included, in any window.
 * `covered` is how many pixels of the window the on-screen bars hide at the top and bottom;
 * `shift` is how far to slide the picture up so the board sits centred in what is left.
 * `room` is what a board look needs around the squares (see boardLooks.js).
 */
export function cameraFraming(N, width, height, covered = { top: 0, bottom: 0 }, room = { side: 0, tall: 0 }) {
  const w = Math.max(width, 1);
  const h = Math.max(height, 1);
  const aspect = w / h;
  const fov = aspect < 0.6 ? 58 : aspect < 1 ? 50 : 42;
  const open = Math.max(h - covered.top - covered.bottom, h * 0.3);
  const halfTray = traySize(N) / 2;
  const across = halfTray * 1.3 + 1.05 + room.side;
  const tall = levelY(N, N - 1, 1) + halfTray * 0.7 + room.tall;
  const tan = Math.tan((fov * Math.PI) / 360);
  // Room is measured at the near edge of the board, where things look biggest.
  const dist = halfTray + Math.max(tall / (tan * (open / h)), across / (tan * aspect));
  return { dist, fov, shift: (covered.bottom - covered.top) / 2 };
}
