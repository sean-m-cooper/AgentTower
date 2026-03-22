// electron/trayManager.js
const { Tray, Menu, nativeImage, app } = require('electron')
const path = require('path')

let tray = null

function createTray(mainWindow) {
  const iconPath = path.join(__dirname, '../assets/tray-icon.png')
  const icon = nativeImage.createFromPath(iconPath)
  tray = new Tray(icon)
  tray.setToolTip('Agent Tower')

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide()
    } else {
      mainWindow.show()
      mainWindow.focus()
    }
  })

  updateMenu(mainWindow, 0)
}

function updateMenu(mainWindow, attentionCount) {
  if (!tray) return
  const label = attentionCount > 0
    ? `${attentionCount} agent${attentionCount > 1 ? 's' : ''} need${attentionCount === 1 ? 's' : ''} your attention`
    : 'All agents running'

  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Agent Tower', enabled: false },
    { label, enabled: false },
    { type: 'separator' },
    { label: 'Show', click: () => { mainWindow.show(); mainWindow.focus() } },
    { label: 'New Session', click: () => {
      mainWindow.show()
      mainWindow.focus()
      mainWindow.webContents.send('tray:newSession')
    }},
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]))

  // Badge count (macOS dock)
  if (process.platform === 'darwin') app.dock.setBadge(attentionCount > 0 ? String(attentionCount) : '')
}

function destroyTray() { tray?.destroy(); tray = null }

module.exports = { createTray, updateMenu, destroyTray }
