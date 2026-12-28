import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '../ThemeProvider'
import { AuthPage } from './AuthPage'

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signInWithOAuth: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
  },
}))

import { supabase } from '../../lib/supabase'
import { AuthError } from '@supabase/supabase-js'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AuthPage', () => {
  it('shows sign-in form and Google button by default', () => {
    render(<ThemeProvider><AuthPage /></ThemeProvider>)
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument()
  })

  it('switches to sign-up mode when "Sign up" is clicked', async () => {
    render(<ThemeProvider><AuthPage /></ThemeProvider>)
    await userEvent.click(screen.getByRole('button', { name: /^sign up$/i }))
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument()
  })

  it('switches back to sign-in from sign-up', async () => {
    render(<ThemeProvider><AuthPage initialMode="sign-up" /></ThemeProvider>)
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }))
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /create account/i })).not.toBeInTheDocument()
  })

  it('switches to forgot-password mode when "Forgot password?" is clicked', async () => {
    render(<ThemeProvider><AuthPage /></ThemeProvider>)
    await userEvent.click(screen.getByRole('button', { name: /forgot password/i }))
    expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument()
  })

  it('switches back to sign-in from forgot-password', async () => {
    render(<ThemeProvider><AuthPage initialMode="forgot-password" /></ThemeProvider>)
    await userEvent.click(screen.getByRole('button', { name: /back to sign in/i }))
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument()
  })

  it('shows verify-email notice after successful sign-up', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValue({ data: { user: null, session: null }, error: null })
    render(<ThemeProvider><AuthPage initialMode="sign-up" /></ThemeProvider>)
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.type(screen.getByLabelText('Confirm password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => {
      expect(screen.getByText(/check your email/i)).toBeInTheDocument()
      expect(screen.getByText(/user@example\.com/i)).toBeInTheDocument()
    })
  })

  it('shows reset-password form when initialMode is reset-password', () => {
    render(<ThemeProvider><AuthPage initialMode="reset-password" /></ThemeProvider>)
    expect(screen.getByRole('button', { name: /update password/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sign in with google/i })).not.toBeInTheDocument()
  })

  it('switches to sign-in mode when SignUpForm fires onSwitchToSignIn', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthError('User already registered'),
    })
    render(<ThemeProvider><AuthPage initialMode="sign-up" /></ThemeProvider>)
    await userEvent.type(screen.getByLabelText('Email'), 'taken@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.type(screen.getByLabelText('Confirm password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign in instead/i })).toBeInTheDocument()
    })
    await userEvent.click(screen.getByRole('button', { name: /sign in instead/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /create account/i })).not.toBeInTheDocument()
    })
  })

  it('switches to forgot-password mode when ResetPasswordForm fires onExpiredLink', async () => {
    vi.mocked(supabase.auth.updateUser).mockResolvedValue({
      data: { user: null },
      error: new AuthError('Token has expired or is invalid'),
    })
    render(<ThemeProvider><AuthPage initialMode="reset-password" /></ThemeProvider>)
    await userEvent.type(screen.getByLabelText('New password'), 'newpass123')
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'newpass123')
    await userEvent.click(screen.getByRole('button', { name: /update password/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /request a new one/i })).toBeInTheDocument()
    })
    await userEvent.click(screen.getByRole('button', { name: /request a new one/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument()
    })
  })
})
