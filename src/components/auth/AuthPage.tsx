import { useState } from 'react'
import { GoogleButton } from './GoogleButton'
import { AuthDivider } from './AuthDivider'
import { SignInForm } from './SignInForm'
import { SignUpForm } from './SignUpForm'
import { ForgotPasswordForm } from './ForgotPasswordForm'
import { VerifyEmailNotice } from './VerifyEmailNotice'
import { ResetPasswordForm } from './ResetPasswordForm'
import { MoodBand } from './MoodBand'
import { linkText, pageTitle } from '../../lib/styles'

type Mode = 'sign-in' | 'sign-up' | 'forgot-password' | 'verify-email' | 'reset-password'

const TITLES: Record<Mode, string> = {
  'sign-in': 'Sign in',
  'sign-up': 'Create an account',
  'forgot-password': 'Reset your password',
  'verify-email': 'Check your email',
  'reset-password': 'Choose a new password',
}

interface Props {
  initialMode?: Mode
}

export function AuthPage({ initialMode = 'sign-in' }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [verifyEmail, setVerifyEmail] = useState('')

  const handleSignUpSuccess = (email: string) => {
    setVerifyEmail(email)
    setMode('verify-email')
  }

  return (
    <div className="min-h-[100dvh] pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <MoodBand />
      <main className="mx-auto flex max-w-[440px] flex-col gap-5 px-5 pt-9">
        <div>
          <p className="text-lg text-muted">Mood Tracker</p>
          <h1 className={pageTitle}>{TITLES[mode]}</h1>
        </div>

        {mode === 'verify-email' && <VerifyEmailNotice email={verifyEmail} />}
        {mode === 'reset-password' && <ResetPasswordForm onExpiredLink={() => setMode('forgot-password')} />}
        {mode === 'forgot-password' && (
          <>
            <ForgotPasswordForm />
            <button type="button" onClick={() => setMode('sign-in')} className={`${linkText} min-h-11 self-start`}>
              Back to sign in
            </button>
          </>
        )}

        {(mode === 'sign-in' || mode === 'sign-up') && (
          <>
            <GoogleButton />
            <AuthDivider />
            {mode === 'sign-in' ? (
              <SignInForm onForgotPassword={() => setMode('forgot-password')} />
            ) : (
              <SignUpForm onSuccess={handleSignUpSuccess} onSwitchToSignIn={() => setMode('sign-in')} />
            )}
            <p className="text-muted">
              {mode === 'sign-in' ? 'No account? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
                className={`${linkText} min-h-11`}
              >
                {mode === 'sign-in' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
