import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMedications } from '../../hooks/useMedications'
import { useReminders } from '../../hooks/useReminders'
import type { Reminder } from '../../lib/database.types'
import { isNativePlatform, requestNotificationPermission } from '../../lib/notifications'
import { linkText, pageTitle, sectionTitle } from '../../lib/styles'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Skeleton } from '../ui/Skeleton'
import { ReminderForm } from './ReminderForm'
import { ReminderRow } from './ReminderRow'

const REFUSED =
  "Your phone isn't allowing notifications from Mood Tracker. Allow them in your phone's Settings, then try again."

const couldNotSave = (error: string | null) => error && `Couldn't save: ${error}`

export function RemindersPage() {
  const { reminders, loading, error, addReminder, updateReminder, deleteReminder } = useReminders()
  const { medications, loading: medsLoading, error: medsError } = useMedications()
  const [openId, setOpenId] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Reminder | null>(null)
  const native = isNativePlatform()

  /** On a phone, a reminder is only useful once notifications are allowed. */
  const withPermission = async (action: () => Promise<string | null>): Promise<string | null> => {
    if (native && !(await requestNotificationPermission())) return REFUSED
    return couldNotSave(await action())
  }
  const run = async (action: Promise<string | null>) => {
    setProblem(null)
    setProblem(await action)
  }
  const toggleOpen = (id: string) => setOpenId(prev => (prev === id ? null : id))
  const turnOff = async (id: string) => couldNotSave(await updateReminder(id, { enabled: false }))
  const turnOn = (id: string) => withPermission(() => updateReminder(id, { enabled: true }))

  if (loading || medsLoading) {
    return (
      <div role="status" aria-label="Loading" className="max-w-[600px] px-5 pt-6">
        <Skeleton className="h-9 w-44" />
        {[0, 1, 2].map(i => <Skeleton key={i} className="mt-6 h-12" />)}
      </div>
    )
  }

  const loadError = error ?? medsError
  if (loadError) {
    return (
      <p role="alert" className="px-5 py-12 text-danger">
        Couldn't load your reminders: {loadError}. Check your connection and reload.
      </p>
    )
  }

  const checkIns = reminders.filter(r => r.kind === 'daily_log')

  return (
    <div className="max-w-[600px] px-5 pb-12">
      <h1 className={`${pageTitle} pb-4 pt-6`}>Reminders</h1>
      {!native && (
        <p className="mb-4 rounded-md border border-line bg-panel px-3.5 py-3">
          Reminders arrive on your phone. Turn them on in the iPhone or Android app.
        </p>
      )}
      {problem && <p role="alert" className="mb-4 text-danger">{problem}</p>}

      <section aria-labelledby="check-ins">
        <h2 id="check-ins" className={sectionTitle}>Daily check-in</h2>
        {checkIns.length === 0 && (
          <p className="py-2.5 text-muted">No check-ins yet. Add one to get a nudge each day.</p>
        )}
        {checkIns.map(r => (
          <ReminderRow
            key={r.id}
            name={r.label || 'Daily check-in'}
            time={r.time}
            enabled={r.enabled}
            switchDisabled={!native}
            open={openId === r.id}
            onToggleOpen={() => toggleOpen(r.id)}
            onSwitch={on => void run(on ? turnOn(r.id) : turnOff(r.id))}
          >
            <ReminderForm
              initial={r}
                hasMessage
                submitLabel="Save changes"
                onSubmit={async draft => couldNotSave(await updateReminder(r.id, draft))}
                onCancel={() => toggleOpen(r.id)}
                onDelete={() => setDeleting(r)}
              />
          </ReminderRow>
        ))}
        {openId === 'new' ? (
          <ReminderForm
            initial={{ time: '21:00', label: null }}
            hasMessage
            submitLabel="Add check-in"
            onSubmit={draft => withPermission(() => addReminder({ kind: 'daily_log', medication_id: null, ...draft }))}
            onCancel={() => setOpenId(null)}
          />
        ) : (
          <button type="button" onClick={() => setOpenId('new')} className={`mt-3 min-h-11 ${linkText}`}>
            Add a check-in
          </button>
        )}
      </section>

      <section aria-labelledby="medications" className="pt-8">
        <h2 id="medications" className={sectionTitle}>Medications</h2>
        {medications.length === 0 && (
          <p className="py-2.5 text-muted">
            None added yet.{' '}
            <Link to="/" state={{ edit: 'meds' }} className={linkText}>Add medications</Link>
          </p>
        )}
        {medications.map(med => {
          const existing = reminders.find(r => r.kind === 'medication' && r.medication_id === med.id)
          const time = existing?.time ?? med.scheduled_time ?? '08:00'
          const add = (at: string) =>
            withPermission(() => addReminder({ kind: 'medication', medication_id: med.id, time: at, label: null }))
          return (
            <ReminderRow
              key={med.id}
              name={med.name}
              detail={med.dose}
              time={time}
              enabled={existing?.enabled ?? false}
              switchDisabled={!native}
              // Without a saved reminder there is nothing to edit until a phone turns it on.
              editDisabled={!native && !existing}
              open={openId === med.id}
              onToggleOpen={() => toggleOpen(med.id)}
              onSwitch={on => void run(!on && existing ? turnOff(existing.id) : existing ? turnOn(existing.id) : add(time.slice(0, 5)))}
            >
              <ReminderForm
                  initial={{ time, label: null }}
                  hasMessage={false}
                  submitLabel={existing ? 'Save changes' : 'Turn on reminder'}
                  onSubmit={async draft =>
                    existing ? couldNotSave(await updateReminder(existing.id, { time: draft.time })) : add(draft.time)}
                  onCancel={() => toggleOpen(med.id)}
                />
            </ReminderRow>
          )
        })}
      </section>

      {deleting && (
        <ConfirmDialog
          title="Delete this check-in?"
          message="You won't be reminded at this time any more."
          confirmLabel="Delete"
          onConfirm={() => {
            const { id } = deleting
            setDeleting(null)
            setOpenId(null)
            void run(deleteReminder(id).then(couldNotSave))
          }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  )
}
