// Cube3 for Windows. Opens the game in its own window, from files on this computer.
// The game itself is the same one as on the web, built from ../frontend.
const fs = require("fs/promises");
const path = require("path");
const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, screen, session } = require("electron");
const { SCHEME, ORIGIN, fileFor } = require("./files");
const { fitTo, loadState, saveState, zoomFor } = require("./windowState");

const GAME_DIR = path.join(__dirname, "..", "game");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
// The game needs nothing from the internet, so the page may load only its own files.
const CSP = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "connect-src 'self' data: blob:", "worker-src 'self' blob:",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-src 'none'",
].join("; ");

let win = null;
let crashes = 0;

// A fixed address of its own, rather than file://, so saved games stay put between updates.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
// The screen version has no headset mode. Off, it never wakes a headset's software.
app.commandLine.appendSwitch("disable-blink-features", "WebXR");

async function serve(request) {
  const file = fileFor(GAME_DIR, request.url);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    return new Response(await fs.readFile(file), {
      headers: {
        "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
        "content-security-policy": CSP,
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

function toggleFullscreen() {
  if (win) win.setFullScreen(!win.isFullScreen());
}

function createWindow() {
  const stateFile = path.join(app.getPath("userData"), "window.json");
  const { maximized, fullscreen, ...bounds } = loadState(stateFile, screen.getAllDisplays().map((d) => d.workArea));
  const area = ("x" in bounds ? screen.getDisplayMatching(bounds) : screen.getPrimaryDisplay()).workArea;
  // Below 768 wide the game switches to its phone layout.
  const least = fitTo(area, { width: 960, height: 600 });
  let wasMaximized = maximized;
  win = new BrowserWindow({
    ...bounds,
    ...fitTo(area, bounds),
    minWidth: least.width,
    minHeight: least.height,
    fullscreen,
    show: false,
    backgroundColor: "#000000",
    icon: path.join(__dirname, "..", "icon.png"),
    title: "Cube3",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  if (maximized && !fullscreen) win.maximize();
  win.once("ready-to-show", () => win.show());
  win.on("maximize", () => { wasMaximized = true; });
  win.on("unmaximize", () => { if (!win.isFullScreen()) wasMaximized = false; });
  win.on("leave-full-screen", () => { if (wasMaximized) win.maximize(); });
  win.on("close", () => saveState(stateFile, win, wasMaximized));
  win.on("closed", () => { win = null; });

  const page = win.webContents;
  const fitGame = () => page.setZoomFactor(zoomFor(win.getContentSize()[1]));
  win.on("resize", fitGame);
  page.on("did-finish-load", fitGame);
  page.setWindowOpenHandler(() => ({ action: "deny" }));
  page.on("will-navigate", (event) => {
    if (!event.url.startsWith(`${ORIGIN}/`)) event.preventDefault();
  });
  page.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || input.isAutoRepeat) return;
    if (input.key === "F11" || (input.key === "Enter" && input.alt)) {
      event.preventDefault();
      toggleFullscreen();
    }
  });
  page.on("render-process-gone", (_event, { reason }) => {
    if (reason === "clean-exit" || !win) return;
    crashes += 1;
    if (crashes <= 2) return page.reload();
    dialog.showErrorBox("Cube3 stopped", "The game stopped working. Updating your graphics driver may fix this.");
    app.quit();
  });
  win.loadURL(`${ORIGIN}/`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on("window-all-closed", () => app.quit());
  ipcMain.on("cube3:quit", () => win?.close());
  ipcMain.on("cube3:toggle-fullscreen", toggleFullscreen);

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle(SCHEME, serve);
    const ses = session.defaultSession;
    ses.setSpellCheckerLanguages([]); // or it fetches a word list as the game opens
    ses.webRequest.onBeforeRequest({ urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] },
      (_details, done) => done({ cancel: true }));
    // Copying a replay link is the one permission the game uses.
    ses.setPermissionRequestHandler((_page, permission, done) => done(permission === "clipboard-sanitized-write"));
    ses.setPermissionCheckHandler((_page, permission) => permission === "clipboard-sanitized-write");
    createWindow();
  });
}
