import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import { ThemeProvider } from '../ThemeProvider'
import { TabNav } from './TabNav'

vi.mock('../../lib/supabase', () => ({ supabase: {} }))

describe('TabNav', () => {
  it('links to all four pages and marks the current one', () => {
    render(<ThemeProvider><MemoryRouter initialEntries={['/history']}><TabNav /></MemoryRouter></ThemeProvider>)
    expect(screen.getAllByRole('link').map(l => l.textContent)).toEqual(['Today', 'History', 'Charts', 'Reminders'])
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })
  it('treats a past day as part of Today', () => {
    render(<ThemeProvider><MemoryRouter initialEntries={['/log/2026-06-15']}><TabNav /></MemoryRouter></ThemeProvider>)
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
  })
})
