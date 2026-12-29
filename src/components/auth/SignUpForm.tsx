import { useState } from 'react'
import { LabeledInput } from '../ui/LabeledInput'
import { supabase } from '../../lib/supabase'
import { btnPrimary } from '../../lib/styles'

interface Props {
  onSuccess: (email: string) => void
  onSwitchToSignIn: () => void
}

export function SignUpForm({ onSuccess, onSwitchToSignIn }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError(null)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('already registered') || msg.includes('already exists')) {
        setError('already-exists')
      } else {
        setError(error.message)
      }
    } else if (data.user && data.user.identities?.length === 0) {
      // Email enumeration protection returns a fake success with an empty
      // identities array when the address is already registered.
      setError('already-exists')
    } else {
      onSuccess(email)
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <LabeledInput label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
      <LabeledInput label="Password" type="password" autoComplete="new-password" required value={password} onChange={setPassword} />
      <LabeledInput label="Confirm password" type="password" autoComplete="new-password" required value={confirm} onChange={setConfirm} />
      {error === 'already-exists' ? (
        <p role="alert" className="text-danger">
          An account with this email already exists.{' '}
          <button type="button" onClick={onSwitchToSignIn} className="underline">
            Sign in instead?
          </button>
        </p>
      ) : error ? (
        <p role="alert" className="text-danger">{error}</p>
      ) : null}
      <button
        type="submit"
        disabled={loading}
        className={`${btnPrimary} w-full`}
      >
        {loading ? 'Creating account' : 'Create account'}
      </button>
    </form>
  )
}
