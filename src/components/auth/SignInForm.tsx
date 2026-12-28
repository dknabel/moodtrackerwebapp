import { useState } from 'react'
import { LabeledInput } from '../ui/LabeledInput'
import { supabase } from '../../lib/supabase'
import { btnPrimary, linkText } from '../../lib/styles'

interface Props {
  onForgotPassword: () => void
}

export function SignInForm({ onForgotPassword }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <LabeledInput label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
      <LabeledInput label="Password" type="password" autoComplete="current-password" required value={password} onChange={setPassword} />
      {error && (
        <>
          <p role="alert" className="text-danger">{error}</p>
          {error === 'Invalid login credentials' && (
            <p className="text-muted">
              Signed up with Google? Use the button above.
            </p>
          )}
        </>
      )}
      <button
        type="submit"
        disabled={loading}
        className={`${btnPrimary} w-full`}
      >
        {loading ? 'Signing in' : 'Sign in'}
      </button>
      <button
        type="button"
        onClick={onForgotPassword}
        className={`${linkText} min-h-11 self-start`}
      >
        Forgot password?
      </button>
    </form>
  )
}
