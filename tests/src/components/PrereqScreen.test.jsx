// tests/src/components/PrereqScreen.test.jsx
import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import PrereqScreen from '../../../src/components/PrereqScreen.jsx'

it('renders missing tool names', () => {
  render(<PrereqScreen prereqs={{ claude: false, gh: true, opencode: false }} onDismiss={() => {}} />)
  expect(screen.getByText('Claude Code')).toBeInTheDocument()
  expect(screen.getByText('OpenCode')).toBeInTheDocument()
})

it('calls onDismiss when "Continue anyway" is clicked', () => {
  const onDismiss = vi.fn()
  render(<PrereqScreen prereqs={{ claude: false, gh: false, opencode: false }} onDismiss={onDismiss} />)
  fireEvent.click(screen.getByText(/continue anyway/i))
  expect(onDismiss).toHaveBeenCalled()
})

it('shows check for installed tools', () => {
  render(<PrereqScreen prereqs={{ claude: true, gh: false, opencode: false }} onDismiss={() => {}} />)
  expect(screen.getByText('✓')).toBeInTheDocument()
})

it('returns null when all prereqs are met', () => {
  const { container } = render(<PrereqScreen prereqs={{ claude: true, gh: true, opencode: true }} onDismiss={() => {}} />)
  expect(container.firstChild).toBeNull()
})
