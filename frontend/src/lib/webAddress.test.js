import { webAddress } from "./webAddress";

test("a shared link from the web game points at the page it came from", () => {
  expect(webAddress({ protocol: "https:", origin: "https://example.test", pathname: "/game/" }))
    .toBe("https://example.test/game/");
});

test("a shared link from the Windows version points at the web game", () => {
  expect(webAddress({ protocol: "app:", origin: "app://cube3", pathname: "/" }))
    .toBe("https://xrai-studio.github.io/tic-tac-toe/");
});
