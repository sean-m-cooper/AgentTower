// electron/detectors/copilot.js  (CommonJS)
const WAIT_PATTERNS  = [/would you like me to/i, /should I proceed/i, /please confirm/i, /\(y\/n\)/i]
const ERROR_PATTERNS = [/^(ERROR|FATAL)/m]
const DONE_PATTERNS  = [/^✓/m, /completed successfully/i]

function classify(output) {
  if (!output) return null
  if (ERROR_PATTERNS.some(p => p.test(output))) return 'error'
  if (DONE_PATTERNS.some(p => p.test(output)))  return 'done'
  if (WAIT_PATTERNS.some(p => p.test(output)))  return 'waiting'
  return null
}
module.exports = { classify }
