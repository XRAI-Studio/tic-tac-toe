// How the AR board answers to controllers and hands, as plain maths and words.

export const SIZE_LIMITS = [0.6, 2];
export const SIZE_STEP = 1.2; // one press of a size button

export const clampSize = (size) => Math.min(SIZE_LIMITS[1], Math.max(SIZE_LIMITS[0], size));

const IDLE = 0.25; // how far a thumbstick has to lean before it counts
const TURN_SPEED = 1.8; // radians a second
const GROW_SPEED = 0.9;

/** What the thumbsticks ask for in `dt` seconds: left and right turn the board, up and down
 *  size it. Only the way a stick leans most counts, so turning never nudges the size.
 *  gamepads: the browser's Gamepad objects, whose thumbstick is axes 2 and 3. */
export function stickChange(gamepads, dt) {
  const change = { turn: 0, size: 1 };
  for (const pad of gamepads) {
    const x = pad?.axes?.[2] ?? 0;
    const y = pad?.axes?.[3] ?? 0;
    if (Math.max(Math.abs(x), Math.abs(y)) < IDLE) continue;
    if (Math.abs(x) > Math.abs(y)) change.turn += x * TURN_SPEED * dt;
    else change.size *= Math.exp(-y * GROW_SPEED * dt);
  }
  return change;
}

/** True while A (right controller) or X (left controller) is down. */
export const undoHeld = (gamepads) => gamepads.some((pad) => !!pad?.buttons?.[4]?.pressed);

/** The line of help on the panel: how to play until everyone has moved, then how to size the
 *  board until they have done it or clearly don't need to. */
export function hintFor({ moves, players, controllers, resized }) {
  if (moves < players) {
    return controllers
      ? "Pull the trigger on a square to play. Hold it on the light bar to move the board."
      : "Pinch a square to play. Grab the light bar to move the board.";
  }
  if (resized || moves >= players * 4) return null;
  return controllers
    ? "Thumbstick turns and resizes the board. A or X is undo."
    : "To resize, pinch the light bar with both hands and spread them.";
}
