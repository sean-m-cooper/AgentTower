// electron/ipcHandlers.js
const { ipcMain, dialog, BrowserWindow, shell } = require('electron')
const { createSession, killSession, sendInput, getAllSessions, getSession } = require('./ptyManager.js')
const { checkPrereqs } = require('./prereqChecker.js')
const { notifyAgentWaiting } = require('./notificationService.js')
const { updateMenu } = require('./trayManager.js')
const { autoUpdater } = require('electron-updater')
const crypto = require('crypto')

function sendToRenderer(channel, data) {
  const win = BrowserWindow.getAllWindows()[0]
  if (win) win.webContents.send(channel, data)
}

function registerHandlers(mainWindow) {
  // Spawn a new agent session
  ipcMain.handle('session:spawn', async (_, { tool, cwd, task }) => {
    const id = crypto.randomUUID()
    const name = `${tool}-${id.slice(0, 6)}`  // e.g. "claude-abc123"
    createSession({
      id, name, tool, cwd,
      onData: ({ id, chunk }) => {
        sendToRenderer('session:update', { id, type: 'output', chunk })
      },
      onStatusChange: ({ id, status }) => {
        sendToRenderer('session:update', { id, type: 'status', status })
        if (status === 'waiting') {
          const session = getSession(id)
          notifyAgentWaiting({ sessionId: id, sessionName: session?.name ?? id, tool: session?.tool ?? tool })
        }
        const waiting = getAllSessions().filter(s => s.status === 'waiting' || s.status === 'error').length
        updateMenu(mainWindow, waiting)
      },
      onExit: ({ id, status }) => {
        sendToRenderer('session:update', { id, type: 'status', status })
        const waiting = getAllSessions().filter(s => s.status === 'waiting' || s.status === 'error').length
        updateMenu(mainWindow, waiting)
      },
    })
    // Send initial session metadata to renderer
    sendToRenderer('session:update', { id, name, type: 'created', tool, cwd, task, startedAt: Date.now() })
    // If task provided, send it as first input after a short delay
    if (task) {
      setTimeout(() => sendInput(id, task + '\n'), 500)
    }
    return { id }
  })

  // Kill a session
  ipcMain.handle('session:kill', async (_, { id }) => {
    killSession(id)
  })

  // Send input to a session
  ipcMain.handle('session:input', async (_, { id, text }) => {
    sendInput(id, text.endsWith('\n') ? text : text + '\n')
  })

  // Open folder picker dialog
  ipcMain.handle('dialog:selectFolder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: 'Select Project Folder',
    })
    return result.canceled ? null : result.filePaths[0]
  })

  // Check prerequisites
  ipcMain.handle('prereqs:check', async () => checkPrereqs())

  // Open external URL (used by PrereqScreen)
  ipcMain.handle('shell:openExternal', (_, url) => shell.openExternal(url))

  // Install pending update
  ipcMain.handle('update:install', () => autoUpdater.quitAndInstall())
}

module.exports = { registerHandlers }
