import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MoreMenu } from './MoreMenu'
import { ThemeProvider } from '../ThemeProvider'

const signOut = vi.hoisted(() => vi.fn())
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut } } }))

const Where = () => {
  const l = useLocation()
  return <output>{l.pathname} {l.state?.edit}</output>
}
const open = async (at = '/') => {
  render(<ThemeProvider><MemoryRouter initialEntries={[at]}><MoreMenu /><Where /></MemoryRouter></ThemeProvider>)
  await userEvent.click(screen.getByRole('button', { name: 'More' }))
}
beforeEach(() => { localStorage.clear(); vi.clearAllMocks() })

describe('MoreMenu', () => {
  it('opens the edit screen on Today from another page', async () => {
    await open('/charts')
    await userEvent.click(screen.getByRole('button', { name: 'Edit what you track' }))
    expect(screen.getByRole('status')).toHaveTextContent('/ fields')
  })
  it('stays on the day being viewed when editing medications', async () => {
    await open('/log/2026-06-15')
    await userEvent.click(screen.getByRole('button', { name: 'Edit medications' }))
    expect(screen.getByRole('status')).toHaveTextContent('/log/2026-06-15 meds')
  })
  it('switches theme and signs out', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark' }))
    expect(localStorage.getItem('theme')).toBe('dark')
    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalled()
  })
  it('closes on Escape and returns focus', async () => {
    await open()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'More' })).toHaveFocus()
  })
})
