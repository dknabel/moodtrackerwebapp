import { useState } from 'react'
import type { Medication } from '../../lib/database.types'
import { useMedicationLogs } from '../../hooks/useMedicationLogs'
import { formatTime } from '../../lib/dates'
import { btnSecondary, choice } from '../../lib/styles'
import { AnswerRow } from './AnswerRow'

interface MedsRowProps {
  date: string
  medications: Medication[]
  loading: boolean
  error: string | null
  open: boolean
  onToggle: () => void
  onEdit: () => void
}

export function MedsRow({ date, medications, loading: medsLoading, error: medsError, open, onToggle, onEdit }: MedsRowProps) {
  const { logs, loading: logsLoading, error: logsError, setTaken } = useMedicationLogs(date)
  const [saveError, setSaveError] = useState<string | null>(null)

  const loadError = medsError ?? logsError
  const isTaken = (id: string) => logs.some(l => l.medication_id === id && l.taken)

  const toggleTaken = async (id: string) => {
    setSaveError(null)
    setSaveError(await setTaken(id, !isTaken(id)))
  }

  const summary = loadError
    ? 'Not loaded'
    : medsLoading || logsLoading
      ? 'Loading'
      : medications.length === 0
        ? 'None added'
        : `${medications.filter(m => isTaken(m.id)).length} of ${medications.length} taken`

  return (
    <AnswerRow label="Medications" summary={summary} open={open} onToggle={onToggle}>
      {loadError ? (
        <p className="text-danger">Couldn't load medications: {loadError}</p>
      ) : medications.length === 0 ? (
        <button type="button" onClick={onEdit} className={btnSecondary}>Add medications</button>
      ) : (
        <div role="group" aria-label="Taken today" className="flex flex-wrap gap-2">
          {medications.map(med => (
            <button
              key={med.id}
              type="button"
              aria-pressed={isTaken(med.id)}
              onClick={() => void toggleTaken(med.id)}
              className={`${choice} py-2 text-left`}
            >
              {[med.name, med.dose, med.scheduled_time && formatTime(med.scheduled_time)].filter(Boolean).join(', ')}
            </button>
          ))}
        </div>
      )}
      {saveError && <p role="alert" className="mt-3 text-danger">Couldn't save: {saveError}</p>}
    </AnswerRow>
  )
}
