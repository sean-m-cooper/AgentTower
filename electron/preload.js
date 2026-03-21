// electron/preload.js
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('agentTower', {
  // Session management
  spawnSession:  (opts) => ipcRenderer.invoke('session:spawn', opts),
  killSession:   (id)   => ipcRenderer.invoke('session:kill', { id }),
  sendInput:     (id, text) => ipcRenderer.invoke('session:input', { id, text }),

  // File dialog
  selectFolder:  () => ipcRenderer.invoke('dialog:selectFolder'),

  // Prerequisites check
  checkPrereqs:  () => ipcRenderer.invoke('prereqs:check'),

  // Event subscriptions — renderer listens for main→renderer pushes
  onSessionUpdate: (cb) => {
    ipcRenderer.on('session:update', (_, data) => cb(data))
  },
  onUpdateStatus: (cb) => {
    ipcRenderer.on('update:status', (_, data) => cb(data))
  },
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
})
