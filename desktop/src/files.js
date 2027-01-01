// Turns an address inside the game window into a file in the game folder.
const path = require("path");

const SCHEME = "app";
const HOST = "cube3";
const ORIGIN = `${SCHEME}://${HOST}`;

/** Full path of the file behind `url`, or null if the address isn't one of the game's. */
function fileFor(gameDir, url) {
  let pathname;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== `${SCHEME}:` || parsed.host !== HOST) return null;
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }
  const root = path.resolve(gameDir);
  const file = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
  return file.startsWith(root + path.sep) ? file : null;
}

module.exports = { SCHEME, HOST, ORIGIN, fileFor };
