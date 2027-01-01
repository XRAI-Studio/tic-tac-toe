// The only bridge between the game page and Windows: quit, and full screen.
// The page shows its desktop buttons when `window.cube3Desktop` exists, so the web game,
// which has no such object, looks the same as before.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cube3Desktop", {
  quit: () => ipcRenderer.send("cube3:quit"),
  toggleFullscreen: () => ipcRenderer.send("cube3:toggle-fullscreen"),
});
