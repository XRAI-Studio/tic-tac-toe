// Puts the game and the Windows runtime together in desktop/out/Cube3-win32-x64.
// Run it on Windows: setting the program's icon and name needs Windows tools.
const fs = require("fs");
const path = require("path");
const pkg = require("../package.json");

const ROOT = path.join(__dirname, "..");

async function main() {
  const { packager } = await import("@electron/packager");
  const [folder] = await packager({
    dir: path.join(ROOT, "stage"),
    out: path.join(ROOT, "out"),
    name: "Cube3",
    platform: process.env.PACKAGE_PLATFORM || "win32",
    arch: "x64",
    electronVersion: pkg.devDependencies.electron,
    icon: path.join(ROOT, "icon.ico"),
    asar: true,
    overwrite: true,
    prune: false,
    win32metadata: { CompanyName: "XRAI Studio", FileDescription: "Cube3", ProductName: "Cube3" },
  });
  // The game is in English only, so the runtime's other languages are dead weight.
  const locales = path.join(folder, "locales");
  for (const file of fs.readdirSync(locales)) {
    if (!file.startsWith("en-US")) fs.rmSync(path.join(locales, file));
  }
  fs.copyFileSync(path.join(ROOT, "stage", "THIRD-PARTY-NOTICES.txt"), path.join(folder, "THIRD-PARTY-NOTICES.txt"));
  console.log(folder);
}

main().catch((err) => { console.error(err); process.exit(1); });
