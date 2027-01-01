// Lists the open-source code inside the game with its licences, which those licences ask for.
const fs = require("fs");
const path = require("path");

const RULE = "-".repeat(72);
// Two packages' own source maps name files without saying which package they belong to.
const UNNAMED = { "node_modules/shared": "node_modules/lucide-react", "node_modules/src": "node_modules/three-stdlib" };

/** Folder names, under node_modules, of every package whose code is in the built game.
 *  The build's source maps name each file that went in, so build tools stay off the list. */
function shippedPackages(maps) {
  const found = new Set();
  for (const map of maps) {
    for (const source of map.sources || []) {
      const at = source.lastIndexOf("node_modules/");
      if (at < 0) continue;
      const where = source.slice(source.indexOf("node_modules/"));
      const inner = where.lastIndexOf("node_modules/") + "node_modules/".length;
      const [first, second] = where.slice(inner).split("/");
      const dir = where.slice(0, inner) + (first.startsWith("@") ? `${first}/${second}` : first);
      found.add(UNNAMED[dir] || dir);
    }
  }
  return [...found].sort();
}

function licenceText(dir) {
  const file = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => /^(licen[sc]e|copying)/i.test(f));
  return file ? fs.readFileSync(path.join(dir, file), "utf8").trim() : null;
}

function notices({ buildDir, frontendDir, fontDirs }) {
  const js = path.join(buildDir, "static", "js");
  const maps = fs.readdirSync(js).filter((f) => f.endsWith(".map"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(js, f), "utf8")));
  const packages = shippedPackages(maps);
  if (!packages.some((p) => p.endsWith("/three"))) throw new Error("The licence list looks wrong: three.js is not on it");
  const parts = [
    "Cube3 is built with the open-source software below.",
    "The Windows runtime's own licences are in LICENSE and LICENSES.chromium.html.",
  ];
  for (const where of packages) {
    const dir = path.join(frontendDir, where);
    const info = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    parts.push(`${RULE}\n${info.name} ${info.version} (${info.license || "see its licence"})\n\n${
      licenceText(dir) || `No licence file in the package. Author: ${info.author?.name || info.author || "see its project page"}`}`);
  }
  for (const [name, dir] of fontDirs) parts.push(`${RULE}\nFont: ${name}\n\n${licenceText(dir)}`);
  return parts.join("\n\n").replace(/\r?\n/g, "\r\n");
}

module.exports = { shippedPackages, notices };
