import { useState } from 'react'
import { LabeledInput } from '../ui/LabeledInput'
import { supabase } from '../../lib/supabase'
import { btnPrimary } from '../../lib/styles'

interface Props {
  onExpiredLink: () => void
}

export function ResetPasswordForm({ onExpiredLink }: Props) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('expired')) {
        setError('link-expired')
      } else {
        setError(error.message)
      }
    } else {
      setDone(true)
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p>
          Password updated. You're now signed in.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`${btnPrimary} w-full`}
        >
          Continue to app
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <LabeledInput label="New password" type="password" autoComplete="new-password" required value={password} onChange={setPassword} />
      <LabeledInput label="Confirm new password" type="password" autoComplete="new-password" required value={confirm} onChange={setConfirm} />
      {error === 'link-expired' ? (
        <p role="alert" className="text-danger">
          This link has expired.{' '}
          <button type="button" onClick={onExpiredLink} className="underline">
            Request a new one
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
        {loading ? 'Updating' : 'Update password'}
      </button>
    </form>
  )
}
