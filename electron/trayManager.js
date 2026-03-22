// electron/trayManager.js
let tray = null

function createTray(mainWindow) {
  // Stub — full implementation added in Task 14
}

function updateMenu(mainWindow, attentionCount) {
  // Stub — full implementation added in Task 14
}

function destroyTray() { tray?.destroy(); tray = null }

module.exports = { createTray, updateMenu, destroyTray }
