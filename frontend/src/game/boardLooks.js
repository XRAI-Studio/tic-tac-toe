// The board looks a player can choose, as plain names and sizes (no three.js), so the page,
// the headset and the tests can use them without loading any of the art.
//
// Sizes are in board units, where one square is 1.35 wide:
//   foot   how far the frame hangs below level 1
//   reach  how far it stands out past the edge of the squares
//   room   extra space the camera leaves around it, to the sides and above
export const LOOKS = [
  { id: "plain", label: "Plain", foot: 0, reach: 0, room: { side: 0, tall: 0 } },
  { id: "bamboo", label: "Bamboo", foot: 1.25, reach: 1.35, room: { side: 0.55, tall: 0.9 } },
  { id: "jail", label: "Jail", foot: 1.1, reach: 1.45, room: { side: 0.6, tall: 1.3 } },
  { id: "space", label: "Space", foot: 1.4, reach: 1.95, room: { side: 1.0, tall: 1.0 } },
];
export const PLAIN = LOOKS[0];

export const lookById = (id) => LOOKS.find((l) => l.id === id) || PLAIN;

/** The look after this one, for a button that steps through them. */
export const nextLook = (id) => LOOKS[(LOOKS.indexOf(lookById(id)) + 1) % LOOKS.length].id;

const KEY = "cube3_board_look";

export function loadLook() {
  try { return lookById(localStorage.getItem(KEY)).id; } catch { return PLAIN.id; }
}

export function saveLook(id) {
  try { localStorage.setItem(KEY, id); } catch { /* private browsing: the choice lasts for this visit */ }
}
