// tests/src/components/UpdateBanner.test.jsx
import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import UpdateBanner from '../../../src/components/UpdateBanner.jsx'

it('renders the version number', () => {
  render(<UpdateBanner version="1.2.0" onRestart={() => {}} />)
  expect(screen.getByText(/1\.2\.0/)).toBeInTheDocument()
})

it('calls onRestart when button is clicked', () => {
  const onRestart = vi.fn()
  render(<UpdateBanner version="1.2.0" onRestart={onRestart} />)
  fireEvent.click(screen.getByText(/restart to apply/i))
  expect(onRestart).toHaveBeenCalled()
})
