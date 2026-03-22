// tests/src/components/LogView.test.jsx
import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import LogView from '../../../src/components/TerminalPanel/LogView.jsx'

it('renders log lines', () => {
  const log = [
    { type: 'cmd', text: 'Running tests...' },
    { type: 'out', text: 'All 12 tests passed.' },
    { type: 'err', text: 'Error: something broke' },
  ]
  render(<LogView log={log} />)
  expect(screen.getByText('Running tests...')).toBeInTheDocument()
  expect(screen.getByText('All 12 tests passed.')).toBeInTheDocument()
  expect(screen.getByText('Error: something broke')).toBeInTheDocument()
})

it('renders empty log without crashing', () => {
  expect(() => render(<LogView log={[]} />)).not.toThrow()
})
