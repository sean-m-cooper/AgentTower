// tests/src/components/XTermView.test.jsx
import { it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'

// Use vi.hoisted so these refs are available in the hoisted vi.mock calls
const { mockTermInstance, MockTerminal, MockFitAddon } = vi.hoisted(() => {
  const mockTermInstance = {
    loadAddon: vi.fn(),
    open:      vi.fn(),
    write:     vi.fn(),
    onData:    vi.fn(),
    dispose:   vi.fn(),
  }
  const MockTerminal = vi.fn().mockImplementation(function() { return mockTermInstance })
  const MockFitAddon = vi.fn().mockImplementation(function() { return { fit: vi.fn() } })
  return { mockTermInstance, MockTerminal, MockFitAddon }
})

// Mock xterm.js — it requires a canvas context not available in jsdom
vi.mock('@xterm/xterm', () => ({
  Terminal: MockTerminal,
}))
vi.mock('@xterm/addon-fit', () => ({
  FitAddon: MockFitAddon,
}))

import XTermView from '../../../src/components/TerminalPanel/XTermView.jsx'

beforeEach(() => {
  MockTerminal.mockClear()
  mockTermInstance.onData.mockClear()
})

it('mounts without throwing', () => {
  expect(() => render(<XTermView sessionId="s1" initialBuffer={[]} onInput={() => {}} />)).not.toThrow()
})

it('creates a Terminal instance on mount', () => {
  render(<XTermView sessionId="s1" initialBuffer={[]} onInput={() => {}} />)
  expect(MockTerminal).toHaveBeenCalledOnce()
})

it('calls onInput when terminal fires onData', () => {
  const onInput = vi.fn()
  render(<XTermView sessionId="s1" initialBuffer={[]} onInput={onInput} />)
  const onDataCb = mockTermInstance.onData.mock.calls[0][0]
  onDataCb('hello')
  expect(onInput).toHaveBeenCalledWith('s1', 'hello')
})
