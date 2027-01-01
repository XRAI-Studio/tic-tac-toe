// The headset app's match choices, and the words its panel uses for how a match stands.
const KEY = "cube3_quest_setup";
const START = { N: 3, mode: "ai_easy" };
const NAMES = ["Blue", "Red", "Green"];

export const MODES = {
  ai_easy:   { label: "Easy AI",   isAI: true,  difficulty: "easy",   numPlayers: 2 },
  ai_medium: { label: "Medium AI", isAI: true,  difficulty: "medium", numPlayers: 2 },
  ai_hard:   { label: "Hard AI",   isAI: true,  difficulty: "hard",   numPlayers: 2 },
  local_2p:  { label: "2 players", isAI: false, numPlayers: 2 },
  local_3p:  { label: "3 players", isAI: false, numPlayers: 3 },
};

/** The last match set up on this headset, or an easy first one. */
export function loadSetup() {
  try {
    const { N, mode } = JSON.parse(localStorage.getItem(KEY)) || {};
    return { N: N === 4 ? 4 : START.N, mode: MODES[mode] ? mode : START.mode };
  } catch {
    return START;
  }
}

export function saveSetup(setup) {
  try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch { /* not kept, still playable */ }
}

export function statusFor({ result, turn, isAI }, colors) {
  if (result?.draw) return { text: "Draw", color: "#94A3B8" };
  if (result) {
    const text = isAI ? (result.winner === 0 ? "You win" : "The AI wins") : `${NAMES[result.winner]} wins`;
    return { text, color: colors[result.winner] };
  }
  const text = isAI ? (turn === 0 ? "Your turn" : "AI is thinking") : `${NAMES[turn]}'s turn`;
  return { text, color: colors[turn] };
}
