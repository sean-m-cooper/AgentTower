// electron/notificationService.js
const { Notification, BrowserWindow } = require('electron')

// sessionName is the human-readable name (e.g. "api-refactor"), NOT the raw UUID.
function notifyAgentWaiting({ sessionId, sessionName, tool }) {
  if (!Notification.isSupported()) return

  const n = new Notification({
    title: `${sessionName} needs your input`,
    body: `${tool} is waiting for a response`,
    silent: false,
  })

  n.on('click', () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win) {
      win.show()
      win.focus()
      win.webContents.send('notification:focusSession', sessionId)
    }
  })

  n.show()
}

module.exports = { notifyAgentWaiting }
