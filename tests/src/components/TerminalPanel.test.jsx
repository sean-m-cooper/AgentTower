// tests/src/components/TerminalPanel.test.jsx
import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TerminalPanel from '../../../src/components/TerminalPanel/index.jsx'

vi.mock('../../../src/components/TerminalPanel/XTermView.jsx', () => ({
  default: vi.fn().mockImplementation(({ sessionId }) => <div data-testid="xterm-view">{sessionId}</div>)
}))

const session = {
  id: 's1', name: 'test-session', platform: 'claude', status: 'running',
  task: 'Do something', log: [{ type: 'out', text: 'output line' }],
  rawBuffer: [], startedAt: Date.now(),
}

it('shows session name in toolbar', () => {
  render(<TerminalPanel session={session} onClose={() => {}} onSend={() => {}} />)
  expect(screen.getByText(/test-session/)).toBeInTheDocument()
})

it('shows xterm view by default', () => {
  render(<TerminalPanel session={session} onClose={() => {}} onSend={() => {}} />)
  expect(screen.getByTestId('xterm-view')).toBeInTheDocument()
})

it('switches to log view when toggle clicked', () => {
  render(<TerminalPanel session={session} onClose={() => {}} onSend={() => {}} />)
  fireEvent.click(screen.getByText('LOG'))
  expect(screen.getByText('output line')).toBeInTheDocument()
})

it('calls onClose when ESC clicked', () => {
  const onClose = vi.fn()
  render(<TerminalPanel session={session} onClose={onClose} onSend={() => {}} />)
  fireEvent.click(screen.getByText('ESC'))
  expect(onClose).toHaveBeenCalled()
})

it('shows InputBar when status is waiting', () => {
  const waiting = { ...session, status: 'waiting' }
  render(<TerminalPanel session={waiting} onClose={() => {}} onSend={() => {}} />)
  expect(screen.getByPlaceholderText(/reply/i)).toBeInTheDocument()
})
