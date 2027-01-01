const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { fileFor } = require("../src/files");
const { FIRST_RUN, fitTo, loadState, zoomFor } = require("../src/windowState");
const { localHtml, localCss } = require("../scripts/prepare");
const { licenceOf, shippedPackages } = require("../scripts/notices");

const dir = path.resolve("/games/cube3");

test("the game's own addresses lead to its files", () => {
  assert.equal(fileFor(dir, "app://cube3/"), path.join(dir, "index.html"));
  assert.equal(fileFor(dir, "app://cube3/static/js/main.js?v=1#/play"), path.join(dir, "static", "js", "main.js"));
});

test("nothing outside the game folder can be opened", () => {
  for (const url of [
    "app://cube3/../../secret.txt", "app://cube3/%2e%2e/%2e%2e/secret.txt", "app://cube3/..%2f..%2fsecret.txt",
    "app://cube3/..%5c..%5csecret.txt", "app://other/index.html", "file:///etc/passwd", "https://example.test/", "nonsense",
  ]) {
    const file = fileFor(dir, url);
    assert.ok(file === null || file.startsWith(dir + path.sep), `${url} gave ${file}`);
  }
  assert.equal(fileFor(dir, "app://cube3/..%2f..%2fsecret.txt"), null);
});

test("the window comes back where it was, unless that screen is gone", (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cube3-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const file = path.join(tmp, "window.json");
  const screens = [{ x: 0, y: 0, width: 1920, height: 1040 }];
  assert.deepEqual(loadState(file, screens), FIRST_RUN);
  fs.writeFileSync(file, "{broken");
  assert.deepEqual(loadState(file, screens), FIRST_RUN);
  fs.writeFileSync(file, "null");
  assert.deepEqual(loadState(file, screens), FIRST_RUN);
  const saved = { x: 100, y: 50, width: 1200, height: 800, maximized: false, fullscreen: true };
  fs.writeFileSync(file, JSON.stringify(saved));
  assert.deepEqual(loadState(file, screens), saved);
  fs.writeFileSync(file, JSON.stringify({ ...saved, x: 4000 }));
  const moved = loadState(file, screens);
  assert.equal("x" in moved, false);
  assert.equal(moved.width, 1200);
});

test("the game fits a small laptop screen", () => {
  assert.deepEqual(fitTo({ width: 1093, height: 566 }, { width: 1280, height: 800 }), { width: 1093, height: 566 });
  assert.deepEqual(fitTo({ width: 1920, height: 1040 }, { width: 1280, height: 800 }), { width: 1280, height: 800 });
  assert.equal(zoomFor(1000), 1);
  assert.ok(zoomFor(535) < 0.7 && zoomFor(535) > 0.68);
  assert.equal(zoomFor(100), 0.6);
});

test("Google's fonts are replaced by the shipped ones", () => {
  const html = localHtml('<head><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/><link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet"/><link href="/static/css/main.css" rel="stylesheet"></head>');
  assert.equal(html, '<head><link href="/static/css/main.css" rel="stylesheet"><link href="/desktop.css" rel="stylesheet"></head>');
  const rest = "body{margin:0}";
  const address = "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400&family=Orbitron:wght@400;900&display=swap";
  for (const form of [`@import url('${address}');`, `@import url(${address});`, `@import "${address}";`]) {
    assert.equal(localCss(form + rest), rest);
  }
});

test("the licence list names packages, however deep they sit", () => {
  const sources = ["App.js", "../node_modules/three/src/a.js", "../node_modules/@react-three/fiber/dist/b.js",
    "../node_modules/tunnel-rat/node_modules/zustand/c.js", "../node_modules/three/src/d.js", "../node_modules/src/e.ts"];
  assert.deepEqual(shippedPackages([{ sources }]), ["node_modules/@react-three/fiber", "node_modules/three",
    "node_modules/three-stdlib", "node_modules/tunnel-rat/node_modules/zustand"]);
});

test("a package with an unread or missing licence stops the build", () => {
  assert.equal(licenceOf({ name: "three", license: "MIT" }, "text").name, "MIT");
  assert.match(licenceOf({ name: "@react-three/fiber", license: "MIT" }, null).text, /Poimandres[^]*free of charge/);
  assert.throws(() => licenceOf({ name: "new-thing", license: "GPL-3.0" }, "text"), /Read the licence/);
  assert.throws(() => licenceOf({ name: "@react-three/xr", license: "SEE LICENSE IN LICENSE" }, "other terms"), /Read the licence/);
  assert.throws(() => licenceOf({ name: "new-thing", license: "MIT" }, null), /without its licence/);
});
