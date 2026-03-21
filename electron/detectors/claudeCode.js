// electron/detectors/claudeCode.js  (CommonJS)
const WAIT_PATTERNS  = [/\(y\/n\)/i, /[>?]\s*$/, /please confirm/i, /do you want/i]
const ERROR_PATTERNS = [/^error[:\s]/im, /^FATAL/m]
const DONE_PATTERNS  = [/^✓\s/m, /task complete/i, /^Done\./m]

function classify(output) {
  if (!output) return null
  if (ERROR_PATTERNS.some(p => p.test(output))) return 'error'
  if (DONE_PATTERNS.some(p => p.test(output)))  return 'done'
  if (WAIT_PATTERNS.some(p => p.test(output)))  return 'waiting'
  return null
}
module.exports = { classify }
