import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import { useGameState } from "./useGameState";

jest.mock("../api", () => {
  const quiet = () => Promise.resolve({ data: null });
  return { __esModule: true, default: { get: quiet, post: quiet, delete: quiet } };
});

test("two presses before a redraw count as one move each, by different players", () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let game;
  const Probe = () => {
    game = useGameState({ N: 3, mode: "local_2p", isAI: false, numPlayers: 2, user: null });
    return null;
  };
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe />));
  act(() => { game.play(4); game.play(4); game.play(5); });
  expect(game.history).toEqual([{ player: 0, flat: 4 }, { player: 1, flat: 5 }]);
  expect(game.board[4]).toBe(0);
  expect(game.board[5]).toBe(1);
  act(() => root.unmount());
});
