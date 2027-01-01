import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import api from "../api";
import { useGameState } from "./useGameState";

jest.mock("../api", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), delete: jest.fn() } }));

let root;
function start(options) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const seen = {};
  const Probe = () => {
    seen.game = useGameState({ N: 3, mode: "local_2p", isAI: false, numPlayers: 2, user: null, ...options });
    return null;
  };
  root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe />));
  return seen;
}
const VS_EASY = { mode: "ai_easy", isAI: true, difficulty: "easy" };

beforeEach(() => {
  jest.useFakeTimers();
  api.get.mockResolvedValue({ data: null });
  api.delete.mockResolvedValue({ data: null });
  api.post.mockImplementation((path) => Promise.resolve({ data: path === "/games/record" ? { game_id: "game-1" } : null }));
});
afterEach(() => { act(() => root.unmount()); jest.useRealTimers(); });

test("two presses before a redraw count as one move each, by different players", () => {
  const seen = start();
  act(() => { seen.game.play(4); seen.game.play(4); seen.game.play(5); });
  expect(seen.game.history).toEqual([{ player: 0, flat: 4 }, { player: 1, flat: 5 }]);
  expect(seen.game.board[4]).toBe(0);
  expect(seen.game.board[5]).toBe(1);
});

test("between two players, undo takes back one move at a time", () => {
  const seen = start();
  expect(seen.game.canUndo).toBe(false);
  act(() => { seen.game.play(4); seen.game.play(5); });
  act(() => seen.game.undo());
  expect(seen.game.history).toEqual([{ player: 0, flat: 4 }]);
  expect(seen.game.board[5]).toBeNull();
  act(() => { seen.game.undo(); seen.game.undo(); });
  expect(seen.game.history).toEqual([]);
  expect(seen.game.canUndo).toBe(false);
});

test("against the computer, undo takes back your move and its reply", () => {
  const seen = start(VS_EASY);
  act(() => seen.game.play(0));
  act(() => jest.advanceTimersByTime(1000));
  expect(seen.game.history).toHaveLength(2);
  act(() => seen.game.undo());
  expect(seen.game.history).toEqual([]);
  expect(seen.game.board.every((v) => v === null)).toBe(true);
  expect(seen.game.turn).toBe(0);
});

test("undo and another move, while the computer is thinking: it answers the new move", () => {
  const seen = start(VS_EASY);
  act(() => seen.game.play(0));
  act(() => { seen.game.undo(); seen.game.play(1); jest.advanceTimersByTime(1000); });
  expect(seen.game.history).toEqual([{ player: 0, flat: 1 }]);
  act(() => jest.advanceTimersByTime(1000));
  expect(seen.game.history).toHaveLength(2);
  expect(seen.game.board[0] === 0).toBe(false);
});

test("undo while the computer is thinking: its late reply never lands", () => {
  const seen = start(VS_EASY);
  act(() => seen.game.play(0));
  expect(seen.game.aiThinking).toBe(true);
  act(() => { seen.game.undo(); jest.advanceTimersByTime(1000); }); // both before a redraw
  act(() => jest.advanceTimersByTime(1000));
  expect(seen.game.history).toEqual([]);
  expect(seen.game.aiThinking).toBe(false);
  act(() => seen.game.play(1));
  act(() => jest.advanceTimersByTime(1000));
  expect(seen.game.history[0]).toEqual({ player: 0, flat: 1 });
  expect(seen.game.history).toHaveLength(2);
});

test("undoing the winning move reopens the game and takes it out of the records", async () => {
  const seen = start({ user: { name: "Player" } });
  await act(async () => { [0, 9, 1, 10, 2].forEach((flat) => seen.game.play(flat)); });
  expect(seen.game.result.winner).toBe(0);
  const recorded = () => api.post.mock.calls.filter(([path]) => path === "/games/record");
  expect(recorded()).toHaveLength(1);

  await act(async () => seen.game.undo());
  expect(seen.game.result).toBeNull();
  expect(seen.game.history).toHaveLength(4);
  expect(api.delete).toHaveBeenCalledWith("/games/game-1");

  await act(async () => seen.game.play(2));
  expect(seen.game.result.winner).toBe(0);
  expect(recorded()).toHaveLength(2);
});

test("where undo is not allowed, as in the Daily Cube, every move stands", () => {
  const seen = start({ ...VS_EASY, allowUndo: false });
  act(() => seen.game.play(0));
  expect(seen.game.canUndo).toBe(false);
  act(() => seen.game.undo());
  expect(seen.game.history[0]).toEqual({ player: 0, flat: 0 });
});

test("a game against the computer leaves a saved game between friends alone", () => {
  api.delete.mockClear();
  const user = { user_id: "u1" };
  const seen = start({ ...VS_EASY, user });
  act(() => seen.game.play(0));
  act(() => seen.game.reset());
  expect(api.delete).not.toHaveBeenCalledWith("/games/saved");
  act(() => root.unmount());

  const friends = start({ user });
  act(() => friends.game.play(0));
  act(() => friends.game.reset());
  expect(api.delete).toHaveBeenCalledWith("/games/saved");
});
