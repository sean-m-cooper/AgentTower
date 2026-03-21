// electron/detectors/opencode.js  (CommonJS)
const WAIT_PATTERNS  = [/\?\s*$/, /continue\?/i, /proceed\?/i]
const ERROR_PATTERNS = [/^error[:\s]/im, /failed to/i]
const DONE_PATTERNS  = [/^Done\./m, /^✓/m, /completed\./i]

function classify(output) {
  if (!output) return null
  if (ERROR_PATTERNS.some(p => p.test(output))) return 'error'
  if (DONE_PATTERNS.some(p => p.test(output)))  return 'done'
  if (WAIT_PATTERNS.some(p => p.test(output)))  return 'waiting'
  return null
}
module.exports = { classify }
