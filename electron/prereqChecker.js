// electron/prereqChecker.js
const { execSync } = require('child_process')

function commandExists(cmd) {
  try {
    execSync(`${process.platform === 'win32' ? 'where' : 'which'} ${cmd}`, { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function checkPrereqs() {
  return {
    claude:   commandExists('claude'),
    gh:       commandExists('gh'),
    opencode: commandExists('opencode'),
  }
}

module.exports = { checkPrereqs }
