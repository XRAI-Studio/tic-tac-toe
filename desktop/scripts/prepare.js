// Gathers everything the Windows version is made of into desktop/stage:
// the built web game, its fonts (the web page gets those from Google), and the window code.
const fs = require("fs");
const path = require("path");
const pkg = require("../package.json");
const { notices } = require("./notices");

const ROOT = path.join(__dirname, "..");
const BUILD = path.join(ROOT, "..", "frontend", "build");
const FRONTEND = path.join(ROOT, "..", "frontend");
const STAGE = path.join(ROOT, "stage");
const GAME = path.join(STAGE, "game");
const FONTS = [
  { name: "Outfit", dir: "outfit", weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "IBM Plex Mono", dir: "ibm-plex-mono", weights: [300, 400, 500, 600] },
  { name: "Orbitron", dir: "orbitron", weights: [400, 500, 600, 700, 800, 900] },
];

// A dark, slim scroll bar in place of Windows' white one, and no stray scroll bar on the board.
const WINDOW_STYLE = `
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:rgba(43,79,255,.35);border-radius:5px}
::-webkit-scrollbar-thumb:hover{background:rgba(43,79,255,.6)}
html{background:var(--cube-bg)}
html:has([data-testid="play-screen"]){overflow:hidden}
`;

/** Takes the Google Fonts links out of the page and points it at the fonts shipped with it. */
function localHtml(html) {
  const out = html.replace(/<link\b[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>/g, "");
  if (!out.includes("</head>")) throw new Error("index.html has no </head>");
  return out.replace("</head>", '<link href="/desktop.css" rel="stylesheet"></head>');
}

/** Takes the Google Fonts import out of the styles. The address itself contains semicolons. */
function localCss(css) {
  return css.replace(/@import\s*(?:url\()?\s*(["']?)https:\/\/fonts\.googleapis\.com[^"')\s]*\1\s*\)?\s*;/g, "");
}

const fontSource = (dir) => path.dirname(require.resolve(`@fontsource/${dir}/package.json`));

function filesIn(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
}

function main() {
  if (!fs.existsSync(path.join(BUILD, "index.html"))) {
    throw new Error(`No built game at ${BUILD}. In frontend/, run the build with PUBLIC_URL=/ first.`);
  }
  fs.rmSync(STAGE, { recursive: true, force: true });
  fs.cpSync(BUILD, GAME, { recursive: true, filter: (f) => !f.endsWith(".map") && !f.endsWith(".nojekyll") });

  for (const file of filesIn(GAME)) {
    const change = { ".html": localHtml, ".css": localCss }[path.extname(file)];
    if (!change) continue;
    const text = change(fs.readFileSync(file, "utf8"));
    if (/fonts\.(googleapis|gstatic)\.com/.test(text)) throw new Error(`${file} still asks Google for fonts`);
    fs.writeFileSync(file, text);
  }
  const html = fs.readFileSync(path.join(GAME, "index.html"), "utf8");
  if (html.includes('"/tic-tac-toe/')) throw new Error("The game was built for the web address. Build it with PUBLIC_URL=/");

  const fontDir = path.join(GAME, "fonts");
  fs.mkdirSync(fontDir);
  const rules = [];
  for (const { name, dir, weights } of FONTS) {
    const from = fontSource(dir);
    for (const weight of weights) {
      for (const subset of ["latin-ext", "latin"]) {
        const file = `${dir}-${subset}-${weight}-normal.woff2`;
        const source = path.join(from, "files", file);
        if (!fs.existsSync(source)) {
          if (subset === "latin") throw new Error(`Missing font ${file}`);
          continue;
        }
        fs.copyFileSync(source, path.join(fontDir, file));
        const range = subset === "latin"
          ? "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
          : "U+0100-02BA,U+1E00-1EFF,U+20A0-20AB,U+20AD-20C0";
        rules.push(`@font-face{font-family:'${name}';font-style:normal;font-weight:${weight};font-display:block;src:url(/fonts/${file}) format('woff2');unicode-range:${range}}`);
      }
    }
    fs.copyFileSync(path.join(from, "LICENSE"), path.join(fontDir, `${dir}-LICENSE.txt`));
  }
  fs.writeFileSync(path.join(GAME, "desktop.css"), rules.join("\n") + WINDOW_STYLE);

  fs.cpSync(path.join(ROOT, "src"), path.join(STAGE, "src"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "icon.png"), path.join(STAGE, "icon.png"));
  const { name, productName, version, description, main: entry } = pkg;
  fs.writeFileSync(path.join(STAGE, "package.json"), JSON.stringify({ name, productName, version, description, main: entry }, null, 2));
  fs.writeFileSync(path.join(STAGE, "THIRD-PARTY-NOTICES.txt"), notices({
    buildDir: BUILD, frontendDir: FRONTEND, fontDirs: FONTS.map((f) => [f.name, fontSource(f.dir)]),
  }));
  console.log(`Ready in ${STAGE}`);
}

module.exports = { localHtml, localCss };
if (require.main === module) main();
