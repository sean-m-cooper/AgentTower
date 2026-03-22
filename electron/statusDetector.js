// electron/statusDetector.js
const claudeCode = require('./detectors/claudeCode.js')
const copilot    = require('./detectors/copilot.js')
const opencode   = require('./detectors/opencode.js')

const DETECTORS = { claude: claudeCode, copilot, opencode }

function classify(tool, output) {
  const detector = DETECTORS[tool]
  if (!detector) return null
  return detector.classify(output)
}

module.exports = { classify }
