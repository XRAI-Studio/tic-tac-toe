import { SIZE_LIMITS, clampSize, hintFor, stickChange, undoHeld } from "./arControls";

const pad = (x, y, pressed = false) => ({ axes: [0, 0, x, y], buttons: [{}, {}, {}, {}, { pressed }] });

test("a resting or barely leaning stick does nothing", () => {
  expect(stickChange([pad(0.1, -0.2), null, {}], 0.1)).toEqual({ turn: 0, size: 1 });
});

test("sideways turns, up grows, down shrinks, never both at once", () => {
  const right = stickChange([pad(1, 0.4)], 0.1);
  expect(right.turn).toBeGreaterThan(0);
  expect(right.size).toBe(1);
  const up = stickChange([pad(0.4, -1)], 0.1);
  expect(up.turn).toBe(0);
  expect(up.size).toBeGreaterThan(1);
  expect(stickChange([pad(0, 1)], 0.1).size).toBeLessThan(1);
});

test("sizes stay within the limits", () => {
  expect(clampSize(0.1)).toBe(SIZE_LIMITS[0]);
  expect(clampSize(9)).toBe(SIZE_LIMITS[1]);
  expect(clampSize(1.3)).toBe(1.3);
});

test("A or X on either controller is undo", () => {
  expect(undoHeld([pad(0, 0), pad(0, 0, true)])).toBe(true);
  expect(undoHeld([pad(0, 0), undefined])).toBe(false);
});

test("hints fit what is in the player's hands, then get out of the way", () => {
  const start = { moves: 0, players: 2, resized: false };
  expect(hintFor({ ...start, controllers: true })).toMatch(/trigger/);
  expect(hintFor({ ...start, controllers: false })).toMatch(/Pinch a square/);
  expect(hintFor({ ...start, moves: 2, controllers: false })).toMatch(/both hands/);
  expect(hintFor({ ...start, moves: 2, controllers: true })).toMatch(/Thumbstick/);
  expect(hintFor({ ...start, moves: 2, controllers: false, resized: true })).toBeNull();
  expect(hintFor({ ...start, moves: 8, controllers: true })).toBeNull();
});
