// tests/src/components/AgentCard.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AgentCard from '../../../src/components/AgentCard.jsx'

const baseSession = {
  id: '1',
  name: 'test-session',
  platform: 'claude',
  status: 'running',
  task: 'Write tests for the auth module',
  log: [{ type: 'out', text: 'Scanning files...' }],
  startedAt: Date.now() - 60000,
}

it('renders session name and task', () => {
  render(<AgentCard session={baseSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.getByText('test-session')).toBeInTheDocument()
  expect(screen.getByText('Write tests for the auth module')).toBeInTheDocument()
})

it('shows last log line in preview', () => {
  render(<AgentCard session={baseSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.getByText('Scanning files...')).toBeInTheDocument()
})

it('calls onOpen when card body is clicked', () => {
  const onOpen = vi.fn()
  render(<AgentCard session={baseSession} onOpen={onOpen} onReply={() => {}} />)
  fireEvent.click(screen.getByText('test-session'))
  expect(onOpen).toHaveBeenCalledWith('1')
})

it('shows quick-reply input when status is waiting', () => {
  const waitingSession = { ...baseSession, status: 'waiting' }
  render(<AgentCard session={waitingSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.getByPlaceholderText(/reply/i)).toBeInTheDocument()
})

it('does not show quick-reply input when status is running', () => {
  render(<AgentCard session={baseSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.queryByPlaceholderText(/reply/i)).not.toBeInTheDocument()
})

it('calls onReply with id and text when reply submitted', () => {
  const onReply = vi.fn()
  const waitingSession = { ...baseSession, status: 'waiting' }
  render(<AgentCard session={waitingSession} onOpen={() => {}} onReply={onReply} />)
  const input = screen.getByPlaceholderText(/reply/i)
  fireEvent.change(input, { target: { value: 'yes, proceed' } })
  fireEvent.submit(input.closest('form'))
  expect(onReply).toHaveBeenCalledWith('1', 'yes, proceed')
})
