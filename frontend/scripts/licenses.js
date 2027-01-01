// Runs after every build: writes build/licenses.txt, the open-source code inside the game with
// its licenses, which those licenses ask for. The build's source maps name every file that
// went in, so tools used only for building stay off the list.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const js = path.join(root, "build", "static", "js");
// Two packages' own source maps name files without saying which package they belong to.
const UNNAMED = { "node_modules/shared": "node_modules/lucide-react", "node_modules/src": "node_modules/three-stdlib" };

const found = new Set();
for (const file of fs.readdirSync(js).filter((f) => f.endsWith(".map"))) {
  for (const source of JSON.parse(fs.readFileSync(path.join(js, file), "utf8")).sources || []) {
    const where = source.match(/node_modules\/(?:.*\/node_modules\/)?(?:@[^/]+\/)?[^/]+/)?.[0];
    if (where) found.add(UNNAMED[where] || where);
  }
}
if (!found.has("node_modules/three")) throw new Error("The license list looks wrong: three.js is not on it");

const parts = [...found].sort().map((where) => {
  const dir = path.join(root, where);
  const info = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  const file = fs.readdirSync(dir).find((f) => /^(licen[sc]e|copying)/i.test(f));
  const text = file
    ? fs.readFileSync(path.join(dir, file), "utf8").trim()
    : `No license file in the package. Author: ${info.author?.name || info.author || "see its project page"}`;
  return `${info.name} ${info.version} (${info.license || "see its license"})\n\n${text}`;
});
const text = ["Cube3 is built with this open-source software.", ...parts].join(`\n\n${"-".repeat(60)}\n\n`);
fs.writeFileSync(path.join(root, "build", "licenses.txt"), text);
console.log(`licenses.txt lists ${parts.length} packages.`);
