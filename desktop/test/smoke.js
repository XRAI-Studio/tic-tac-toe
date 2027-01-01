// Opens the finished program the way a player does and plays it:
//   node test/smoke.js <program> [folder for pictures]
// It checks that the board draws, a move lands and the AI answers, that nothing asks for the
// internet, and that a game and its records are still there after the program is reopened.
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { _electron } = require("playwright-core");

const program = path.resolve(process.argv[2]);
const pictures = path.resolve(process.argv[3] || path.join(__dirname, "..", "test-output"));
// The flags after the program's own: a test user folder, plus any given in SMOKE_ARGS.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "cube3-smoke-"));
const extra = (process.env.SMOKE_ARGS || "").split(" ").filter(Boolean);
const appFolder = process.env.SMOKE_APP ? [path.resolve(process.env.SMOKE_APP)] : [];

async function open({ shrink = false } = {}) {
  const app = await _electron.launch({ executablePath: program, args: [...appFolder, `--user-data-dir=${profile}`, ...extra], timeout: 60000 });
  const page = await app.firstWindow();
  const problems = [];
  const outside = [];
  page.on("pageerror", (err) => problems.push(err.message));
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("request", (r) => { if (!/^(app|data|blob|devtools):/.test(r.url())) outside.push(r.url()); });
  await page.getByTestId("main-navbar").waitFor({ timeout: 60000 });
  // The test tool's clicks miss when the page is drawn smaller, as the window does on a low
  // screen like the test machine's. So that is switched off here and checked on its own below.
  if (!shrink) {
    await app.evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows()[0];
      w.removeAllListeners("resize");
      w.webContents.setZoomFactor(1);
    });
  }
  return { app, page, problems, outside };
}

const shot = (page, name) => page.screenshot({ path: path.join(pictures, `${name}.png`) });
const moves = (page) => page.locator('[data-testid^="move-"]').count();

/** Presses around the middle of the board until `want` more moves are on the log. */
async function play(page, want) {
  const box = await page.getByTestId("board-canvas").boundingBox();
  const start = await moves(page);
  for (let i = 0; i < 400; i += 1) {
    const angle = i * 2.4;
    const far = 12 + Math.sqrt(i) * 12;
    const x = box.x + box.width / 2 + Math.cos(angle) * far;
    const y = box.y + box.height / 2 + Math.sin(angle) * far * 0.9;
    await page.mouse.move(x, y);
    await page.waitForTimeout(60);
    const before = await moves(page);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(150);
    if ((await moves(page)) > before) await page.waitForTimeout(1500);
    if ((await moves(page)) - start >= want) return;
    if (await page.getByTestId("result-overlay").count()) return;
  }
  throw new Error(`Only ${(await moves(page)) - start} of ${want} moves landed`);
}

async function main() {
  fs.mkdirSync(pictures, { recursive: true });
  let { app, page, problems, outside } = await open();
  console.log("graphics:", await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl ? gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : "none";
  }));
  assert.equal(await page.evaluate(() => "xr" in navigator), false, "headset mode should be off");
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")));
  for (const font of ["Outfit", "Orbitron", "IBM Plex Mono"]) assert.ok(fonts.includes(font), `${font} did not load`);
  await page.waitForTimeout(1200);
  await shot(page, "1-start");

  // A game against the AI
  await page.getByTestId("landing-play-btn").click();
  await page.getByTestId("mode-ai_easy-btn").click();
  await page.waitForTimeout(800);
  await shot(page, "2-lobby");
  await page.getByTestId("start-game-btn").click();
  await page.getByTestId("board-canvas").waitFor();
  await page.waitForTimeout(2000);
  await play(page, 2);
  assert.ok((await moves(page)) >= 2, "the AI did not answer");
  await shot(page, "3-ai-game");
  for (let i = 0; i < 40 && !(await page.getByTestId("result-overlay").count()); i += 1) await play(page, 2);
  await page.getByTestId("share-btn").click();
  const link = await page.locator('[data-testid="share-url"] input').inputValue();
  assert.match(link, /^https:\/\/xrai-studio\.github\.io\/tic-tac-toe\/#\/replay\/.+/);
  await page.getByText("Copied!").waitFor({ timeout: 5000 });
  assert.equal(await app.evaluate(({ clipboard }) => clipboard.readText()), link, "the link was not copied");
  await shot(page, "4-result");

  // A two-player game, left half way
  await page.getByText("New setup").click();
  await page.getByTestId("size-4-btn").click();
  await page.getByTestId("mode-local_2p-btn").click();
  await page.getByTestId("start-game-btn").click();
  await page.getByTestId("board-canvas").waitFor();
  await page.waitForTimeout(2000);
  await play(page, 5);
  const left = await moves(page);
  await page.waitForTimeout(1000);
  await shot(page, "5-two-players");

  // The board looks, each drawn while the game goes on
  for (const look of ["bamboo", "jail", "space"]) {
    await page.getByTestId(`look-${look}`).click();
    await page.waitForTimeout(2500);
    await shot(page, `5-${look}`);
  }
  assert.equal(await moves(page), left, "changing the look changed the game");

  const full = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
  await page.getByTestId("desktop-fullscreen").click();
  await page.waitForTimeout(1500);
  assert.equal(await full(), true, "the full screen button did nothing");
  // Sent through the window, as a real key press is. The test tool's own key presses go
  // straight to the page and never reach the window.
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].webContents.sendInputEvent({ type: "keyDown", keyCode: "F11" });
  });
  await page.waitForTimeout(1500);
  assert.equal(await full(), false, "F11 did nothing");

  const closed = app.waitForEvent("close");
  await page.getByTestId("desktop-quit").click();
  await closed;
  assert.deepEqual(outside, [], "the game asked for the internet");
  assert.deepEqual(problems, [], "the game reported errors");

  // Opened again: the record and the unfinished game are still there
  ({ app, page, problems, outside } = await open());
  await page.getByTestId("nav-profile").click();
  await page.waitForTimeout(800);
  assert.equal(await page.getByTestId("stat-games").locator("div").last().innerText(), "1");
  await page.getByTestId("nav-lobby").click();
  await page.getByTestId("resume-btn").click();
  await page.getByTestId("board-canvas").waitFor();
  await page.waitForTimeout(1500);
  assert.equal(await moves(page), left, "the unfinished game did not come back");
  assert.equal(await page.getByTestId("look-space").getAttribute("aria-pressed"), "true", "the board look was forgotten");
  await shot(page, "6-resumed");
  await app.close();
  assert.deepEqual(outside, []);
  assert.deepEqual(problems, []);

  // A small laptop: the tallest side panel must still be wholly on screen
  ({ app, page } = await open({ shrink: true }));
  await page.evaluate(() => { window.location.hash = "#/play?size=4&mode=local_3p"; });
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    w.unmaximize();
    w.setContentSize(1000, 560);
  });
  await page.waitForTimeout(2000);
  const panel = await page.getByTestId("level-picker").boundingBox();
  const inside = await page.evaluate(() => window.innerHeight);
  assert.ok(panel.y + panel.height <= inside, `the level map ends at ${panel.y + panel.height} of ${inside}`);
  await shot(page, "7-small-laptop");
  await app.close();
  console.log("All checks passed");
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
