// Lists the open-source code inside the game with its licences, which those licences ask for.
const fs = require("fs");
const path = require("path");

const RULE = "-".repeat(72);
// Two packages' own source maps name files without saying which package they belong to.
const UNNAMED = { "node_modules/shared": "node_modules/lucide-react", "node_modules/src": "node_modules/three-stdlib" };

// Every licence here lets the code go into a game that is sold, as long as its text goes along.
const ALLOWED = new Set(["MIT", "ISC", "Zlib", "0BSD", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0"]);
// MIT, going by their text, though their package.json only says "SEE LICENSE IN LICENSE".
const MIT_BY_TEXT = new Set(["@pmndrs/handle", "@pmndrs/pointer-events", "@pmndrs/xr", "@react-three/handle", "@react-three/xr"]);
// Packages published without their licence file, with the copyright line from their repository.
const LEFT_OUT = { "@react-three/fiber": "Copyright (c) 2019-2025 Poimandres" };
const MIT_START = "Permission is hereby granted, free of charge, to any person obtaining a copy";
const MIT = `${MIT_START}
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

/** The licence name and text to ship for one package. Stops the build when the licence isn't
 *  one of the allowed ones or its text is missing, so a new package can't slip past unread. */
function licenceOf(info, text) {
  const full = text || (LEFT_OUT[info.name] && info.license === "MIT" ? `MIT License\n\n${LEFT_OUT[info.name]}\n\n${MIT}` : null);
  if (!full) throw new Error(`${info.name} came without its licence text`);
  if (ALLOWED.has(info.license)) return { name: info.license, text: full };
  if (MIT_BY_TEXT.has(info.name) && full.includes(MIT_START)) return { name: "MIT", text: full };
  throw new Error(`Read the licence of ${info.name} (${info.license}) before shipping it in a game that is sold`);
}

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
    const licence = licenceOf(info, licenceText(dir));
    parts.push(`${RULE}\n${info.name} ${info.version} (${licence.name})\n\n${licence.text}`);
  }
  for (const [name, dir] of fontDirs) parts.push(`${RULE}\nFont: ${name}\n\n${licenceText(dir)}`);
  return parts.join("\n\n").replace(/\r?\n/g, "\r\n");
}

module.exports = { licenceOf, shippedPackages, notices };
