// electron/main.js
const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const isDev = require('electron-is-dev')

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#06060e',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/renderer/index.html'))
  }

  mainWindow.on('close', (e) => {
    // Intentionally empty in this chunk — tray hide-to-tray logic is added in Task 14 (Chunk 5)
  })
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Temporary placeholder IPC handlers — ALL of these are replaced in Task 11.
// Do NOT add permanent handlers here; they belong in electron/ipcHandlers.js.
ipcMain.handle('dialog:selectFolder', async () => null)
ipcMain.handle('session:spawn',  async (_, opts) => { console.log('spawn:', opts); return null })
ipcMain.handle('session:kill',   async (_, { id }) => { console.log('kill:', id) })
ipcMain.handle('session:input',  async (_, { id, text }) => { console.log('input:', id, text) })
ipcMain.handle('prereqs:check',  async () => ({ claude: false, gh: false, opencode: false }))
