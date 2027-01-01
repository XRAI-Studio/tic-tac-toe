const LIVE_GAME = "https://xrai-studio.github.io/tic-tac-toe/";

/** The address to put in front of a shared link. In the browser that is the page itself. The
 *  Windows version's own address opens nowhere else, so its links point at the live web game. */
export function webAddress({ protocol, origin, pathname } = window.location) {
  return protocol === "http:" || protocol === "https:" ? `${origin}${pathname}` : LIVE_GAME;
}
