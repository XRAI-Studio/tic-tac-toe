import { MODES, loadSetup, saveSetup, statusFor } from "./setup";

const colors = ["blue", "red", "green"];

beforeEach(() => localStorage.clear());

test("remembers the last match, and falls back when what is stored makes no sense", () => {
  expect(loadSetup()).toEqual({ N: 3, mode: "ai_easy" });
  saveSetup({ N: 4, mode: "local_3p" });
  expect(loadSetup()).toEqual({ N: 4, mode: "local_3p" });
  localStorage.setItem("cube3_quest_setup", "{");
  expect(loadSetup()).toEqual({ N: 3, mode: "ai_easy" });
  saveSetup({ N: 9, mode: "nonsense" });
  expect(loadSetup()).toEqual({ N: 3, mode: "ai_easy" });
});

test("says whose turn it is and who won", () => {
  const ai = MODES.ai_hard;
  const three = MODES.local_3p;
  expect(statusFor({ result: null, turn: 1, ...ai }, colors)).toEqual({ text: "AI is thinking", color: "red" });
  expect(statusFor({ result: null, turn: 2, ...three }, colors)).toEqual({ text: "Green's turn", color: "green" });
  expect(statusFor({ result: { winner: 0 }, turn: 1, ...ai }, colors).text).toBe("You win");
  expect(statusFor({ result: { winner: 1 }, turn: 0, ...three }, colors).text).toBe("Red wins");
  expect(statusFor({ result: { draw: true }, turn: 0, ...ai }, colors).text).toBe("Draw");
});
