import { useState } from 'react'
import type { Medication } from '../../lib/database.types'
import { formatTime } from '../../lib/dates'
import { btnPrimary, btnQuiet, linkText } from '../../lib/styles'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { LabeledInput } from '../ui/LabeledInput'
import { Sheet } from '../ui/Sheet'

interface MedData {
  name: string
  dose: string
  scheduled_time: string | null
}

interface Props {
  medications: Medication[]
  onAdd: (data: MedData) => Promise<string | null>
  onUpdate: (id: string, data: MedData) => Promise<string | null>
  onDeactivate: (id: string) => Promise<string | null>
  onClose: () => void
}

interface MedFormProps {
  initial: MedData
  submitLabel: string
  onSubmit: (data: MedData) => Promise<string | null>
  /** Called after saving, and when cancelled. */
  onDone: () => void
  /** Left out when there is nothing to go back to. */
  canCancel: boolean
  onRemove?: () => void
}

function MedForm({ initial, submitLabel, onSubmit, onDone, canCancel, onRemove }: MedFormProps) {
  const [name, setName] = useState(initial.name)
  const [dose, setDose] = useState(initial.dose)
  const [time, setTime] = useState(initial.scheduled_time?.slice(0, 5) ?? '')
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const problem = await onSubmit({ name: name.trim(), dose: dose.trim(), scheduled_time: time || null })
    if (problem) setError(problem)
    else onDone()
  }

  return (
    <form onSubmit={e => void submit(e)} className="flex flex-col gap-4 border-b border-line pb-5 pt-3">
      <LabeledInput label="Name" value={name} onChange={setName} />
      <LabeledInput label="Dose" value={dose} onChange={setDose} />
      <LabeledInput label="Time (optional)" type="time" value={time} onChange={setTime} />
      {error && <p role="alert" className="text-danger">Couldn't save: {error}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <button type="submit" disabled={!name.trim() || !dose.trim()} className={btnPrimary}>{submitLabel}</button>
        {canCancel && <button type="button" onClick={onDone} className={btnQuiet}>Cancel</button>}
        {onRemove && <button type="button" onClick={onRemove} className={`${btnQuiet} ml-auto !text-danger`}>Remove</button>}
      </div>
    </form>
  )
}

const EMPTY: MedData = { name: '', dose: '', scheduled_time: null }

export function ManageMedsModal({ medications, onAdd, onUpdate, onDeactivate, onClose }: Props) {
  /** A medication's id, or "new". */
  const [editing, setEditing] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Medication | null>(null)
  const none = medications.length === 0

  const remove = async (med: Medication) => {
    setListError(null)
    const error = await onDeactivate(med.id)
    if (error) setListError(error)
    else setEditing(null)
  }

  return (
    <Sheet title="Edit medications" onClose={onClose}>
      {medications.map(med =>
        editing === med.id ? (
          <MedForm
            key={med.id}
            initial={med}
            submitLabel="Save changes"
            onSubmit={data => onUpdate(med.id, data)}
            onDone={() => setEditing(null)}
            canCancel
            onRemove={() => setRemoving(med)}
          />
        ) : (
          <div key={med.id} className="flex min-h-[60px] items-center gap-4 border-b border-line">
            <div className="min-w-0 flex-1 py-2">
              <p className="break-words font-semibold">{med.name}</p>
              <p className="break-words text-[15px] text-muted">
                {[med.dose, med.scheduled_time && formatTime(med.scheduled_time)].filter(Boolean).join(', ')}
              </p>
            </div>
            <button type="button" onClick={() => setEditing(med.id)} aria-label={`Edit ${med.name}`} className={`min-h-11 ${linkText}`}>
              Edit
            </button>
          </div>
        )
      )}
      {listError && <p role="alert" className="mt-3 text-danger">Couldn't save: {listError}</p>}

      {none || editing === 'new' ? (
        <MedForm
          key={`new-${medications.length}`}
          initial={EMPTY}
          submitLabel="Add"
          onSubmit={onAdd}
          onDone={() => setEditing(null)}
          canCancel={!none}
        />
      ) : (
        <button type="button" onClick={() => setEditing('new')} className={`mt-3 min-h-11 ${linkText}`}>
          Add a medication
        </button>
      )}

      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name}?`}
          message="Past history is kept."
          confirmLabel="Remove"
          onConfirm={() => {
            const med = removing
            setRemoving(null)
            void remove(med)
          }}
          onCancel={() => setRemoving(null)}
        />
      )}
    </Sheet>
  )
}
