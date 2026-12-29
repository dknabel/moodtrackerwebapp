import { useState } from 'react'
import { LabeledInput } from '../ui/LabeledInput'
import { supabase } from '../../lib/supabase'
import { btnPrimary } from '../../lib/styles'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    if (error) {
      setError(error.message)
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <p>
        Password reset email sent. Check your inbox and click the link.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <LabeledInput label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
      {error && <p role="alert" className="text-danger">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className={`${btnPrimary} w-full`}
      >
        {loading ? 'Sending' : 'Send reset link'}
      </button>
    </form>
  )
}
