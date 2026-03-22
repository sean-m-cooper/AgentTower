// electron/updater.js
const { autoUpdater } = require('electron-updater')
const { BrowserWindow } = require('electron')

function setupUpdater() {
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('update-downloaded', (info) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send('update:status', {
      status: 'ready',
      version: info.version,
    })
  })

  autoUpdater.checkForUpdatesAndNotify().catch(() => {
    // Silently ignore update check failures (e.g., no internet)
  })
}

module.exports = { setupUpdater }
