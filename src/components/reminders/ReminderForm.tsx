import { useState } from 'react'
import { btnPrimary, btnQuiet } from '../../lib/styles'
import { LabeledInput } from '../ui/LabeledInput'

export interface ReminderDraft {
  time: string
  label: string | null
}

interface ReminderFormProps {
  initial: ReminderDraft
  /** Check-ins can carry a message; medications use their own name. */
  hasMessage: boolean
  submitLabel: string
  /** Resolves to a problem to show, or null once saved. */
  onSubmit: (draft: ReminderDraft) => Promise<string | null>
  onCancel: () => void
  onDelete?: () => void
}

export function ReminderForm({ initial, hasMessage, submitLabel, onSubmit, onCancel, onDelete }: ReminderFormProps) {
  const [time, setTime] = useState(initial.time.slice(0, 5))
  const [message, setMessage] = useState(initial.label ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const problem = await onSubmit({ time, label: hasMessage ? message.trim() || null : initial.label })
    setSaving(false)
    if (problem) setError(problem)
    else onCancel()
  }

  return (
    <form onSubmit={e => void submit(e)} className="flex flex-col gap-4 pb-5 pt-2">
      <LabeledInput label="Time" type="time" required value={time} onChange={setTime} />
      {hasMessage && (
        <LabeledInput label="Message (optional)" value={message} placeholder="Daily check-in" onChange={setMessage} />
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <button type="submit" disabled={saving || !time} className={btnPrimary}>{submitLabel}</button>
        <button type="button" onClick={onCancel} className={btnQuiet}>Cancel</button>
        {onDelete && (
          <button type="button" onClick={onDelete} className={`${btnQuiet} ml-auto !text-danger`}>Delete check-in</button>
        )}
      </div>
    </form>
  )
}
