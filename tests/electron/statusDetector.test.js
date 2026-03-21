// tests/electron/statusDetector.test.js
// electron/ uses CommonJS — import via createRequire so Vitest can load CJS modules
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const { classify: classifyClaude }   = require('../../electron/detectors/claudeCode.js')
const { classify: classifyCopilot }  = require('../../electron/detectors/copilot.js')
const { classify: classifyOpencode } = require('../../electron/detectors/opencode.js')

describe('claudeCode detector', () => {
  it('returns waiting for y/n prompt', () => {
    expect(classifyClaude('Do you want to proceed? (y/n) ')).toBe('waiting')
  })
  it('returns waiting for > prompt at end of line', () => {
    expect(classifyClaude('Enter your choice > ')).toBe('waiting')
  })
  it('returns error for ERROR keyword', () => {
    expect(classifyClaude('ERROR: Something went wrong')).toBe('error')
  })
  it('returns done for checkmark completion', () => {
    expect(classifyClaude('✓ Task complete')).toBe('done')
  })
  it('returns null for normal output', () => {
    expect(classifyClaude('Analyzing files...')).toBeNull()
  })
  it('returns null for empty output', () => {
    expect(classifyClaude('')).toBeNull()
  })
})

describe('copilot detector', () => {
  it('returns waiting for Would you like me to', () => {
    expect(classifyCopilot('Would you like me to proceed with this change?')).toBe('waiting')
  })
  it('returns waiting for Should I proceed', () => {
    expect(classifyCopilot('Should I proceed with the refactor?')).toBe('waiting')
  })
  it('returns waiting for Please confirm', () => {
    expect(classifyCopilot('Please confirm (y/n):')).toBe('waiting')
  })
  it('returns error for FATAL', () => {
    expect(classifyCopilot('FATAL: connection refused')).toBe('error')
  })
  it('returns null for normal output', () => {
    expect(classifyCopilot('Reading file contents...')).toBeNull()
  })
})

describe('opencode detector', () => {
  it('returns waiting for ? prompt', () => {
    expect(classifyOpencode('Continue? ')).toBe('waiting')
  })
  it('returns error for error: prefix', () => {
    expect(classifyOpencode('error: failed to parse')).toBe('error')
  })
  it('returns done for Done. marker', () => {
    expect(classifyOpencode('Done.')).toBe('done')
  })
  it('returns null for normal output', () => {
    expect(classifyOpencode('Processing...')).toBeNull()
  })
})
