// tests/src/components/NewSessionWizard.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import NewSessionWizard from '../../../src/components/NewSessionWizard/index.jsx'

it('renders tool picker on step 1', () => {
  render(<NewSessionWizard onSpawn={() => {}} onClose={() => {}} />)
  expect(screen.getByText('Select Agent Tool')).toBeInTheDocument()
  expect(screen.getByText('Claude Code')).toBeInTheDocument()
})

it('advances to step 2 when a tool is selected', () => {
  render(<NewSessionWizard onSpawn={() => {}} onClose={() => {}} />)
  fireEvent.click(screen.getByText('Claude Code'))
  expect(screen.getByText('Configure Session')).toBeInTheDocument()
  expect(screen.getByPlaceholderText('No folder selected')).toBeInTheDocument()
})

it('calls onClose when cancel is clicked', () => {
  const onClose = vi.fn()
  render(<NewSessionWizard onSpawn={() => {}} onClose={onClose} />)
  fireEvent.click(screen.getByText('CANCEL'))
  expect(onClose).toHaveBeenCalled()
})

it('goes back to step 1 when BACK is clicked', () => {
  render(<NewSessionWizard onSpawn={() => {}} onClose={() => {}} />)
  fireEvent.click(screen.getByText('Claude Code'))
  expect(screen.getByText('Configure Session')).toBeInTheDocument()
  fireEvent.click(screen.getByText('BACK'))
  expect(screen.getByText('Select Agent Tool')).toBeInTheDocument()
})
