import { useId, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { CustomField, FieldConfig, FieldType } from '../../lib/database.types'
import { isCompatibleTypeChange, validateField, type FieldData } from '../../lib/fields'
import { btnPrimary, btnQuiet, input, linkText } from '../../lib/styles'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { LabeledInput } from '../ui/LabeledInput'
import { Sheet } from '../ui/Sheet'

interface Props {
  fields: CustomField[]
  onAdd: (data: FieldData) => Promise<string | null>
  onUpdate: (id: string, data: FieldData & { show_in_charts?: boolean }) => Promise<string | null>
  onArchive: (id: string) => Promise<string | null>
  onReactivate: (id: string) => Promise<string | null>
  onDelete: (id: string) => Promise<string | null>
  onMove: (id: string, direction: -1 | 1) => Promise<string | null>
  onClose: () => void
}

interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  action: () => void | Promise<void>
}

interface FormValues {
  name: string
  type: FieldType
  min: string
  max: string
  lowLabel: string
  highLabel: string
  unit: string
  options: string
  show_in_charts: boolean
}

const EMPTY: FormValues = {
  name: '', type: 'slider', min: '1', max: '10',
  lowLabel: '', highLabel: '', unit: '', options: '', show_in_charts: true,
}

function toConfig(v: FormValues): FieldConfig {
  switch (v.type) {
    case 'slider':
      return {
        min: Number(v.min), max: Number(v.max),
        lowLabel: v.lowLabel, highLabel: v.highLabel,
      }
    case 'number':
      return v.unit ? { unit: v.unit } : {}
    case 'tags':
      return { options: v.options.split(',').map(s => s.trim()).filter(Boolean) }
    default:
      return {}
  }
}

function toFormValues(f: CustomField): FormValues {
  return {
    name: f.name,
    type: f.type,
    min: String(f.config.min ?? 1),
    max: String(f.config.max ?? 10),
    lowLabel: f.config.lowLabel ?? '',
    highLabel: f.config.highLabel ?? '',
    unit: f.config.unit ?? '',
    options: (f.config.options ?? []).join(', '),
    show_in_charts: f.show_in_charts,
  }
}

const TYPE_LABELS: Record<FieldType, string> = {
  slider: 'Scale',
  number: 'Number',
  toggle: 'Yes or no',
  text: 'Written note',
  tags: 'Tags',
}

interface FieldFormProps {
  values: FormValues
  onChange: (values: FormValues) => void
  error: string | null
  submitLabel: string
  onSubmit: () => void
  onCancel: () => void
  /** Set only when editing something that already exists. */
  onArchive?: () => void
}

function FieldForm({ values, onChange, error, submitLabel, onSubmit, onCancel, onArchive }: FieldFormProps) {
  const typeId = useId()
  const set = <K extends keyof FormValues>(key: K) => (value: FormValues[K]) => onChange({ ...values, [key]: value })
  return (
    <form
      onSubmit={e => { e.preventDefault(); onSubmit() }}
      className="flex flex-col gap-4 border-b border-line pb-5 pt-3"
    >
      <LabeledInput label="Name" value={values.name} onChange={set('name')} />
      <div>
        <label htmlFor={typeId} className="mb-1.5 block text-[15px] text-muted">Type</label>
        <select
          id={typeId}
          className={input}
          value={values.type}
          onChange={e => set('type')(e.target.value as FieldType)}
        >
          {(Object.keys(TYPE_LABELS) as FieldType[]).map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
      </div>
      {values.type === 'slider' && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <LabeledInput label="Lowest" type="number" value={values.min} onChange={set('min')} />
          <LabeledInput label="Highest" type="number" value={values.max} onChange={set('max')} />
          <LabeledInput label="Word for lowest" value={values.lowLabel} placeholder="Low" onChange={set('lowLabel')} />
          <LabeledInput label="Word for highest" value={values.highLabel} placeholder="High" onChange={set('highLabel')} />
        </div>
      )}
      {values.type === 'number' && (
        <LabeledInput label="Unit (optional)" value={values.unit} placeholder="cups" onChange={set('unit')} />
      )}
      {values.type === 'tags' && (
        <LabeledInput label="Tags, separated by commas" value={values.options} placeholder="Work, Family, Rest" onChange={set('options')} />
      )}
      {onArchive && values.type !== 'text' && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={values.show_in_charts}
            onChange={e => set('show_in_charts')(e.target.checked)}
            className="size-5 accent-ink"
          />
          Show in charts
        </label>
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <button type="submit" disabled={!values.name.trim()} className={btnPrimary}>{submitLabel}</button>
        <button type="button" onClick={onCancel} className={btnQuiet}>Cancel</button>
        {onArchive && (
          <button type="button" onClick={onArchive} className={`${btnQuiet} ml-auto !text-danger`}>Archive</button>
        )}
      </div>
    </form>
  )
}

export function ManageFieldsModal({
  fields, onAdd, onUpdate, onArchive, onReactivate, onDelete, onMove, onClose,
}: Props) {
  const [adding, setAdding] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY)
  const [editId, setEditId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState(EMPTY)
  const [addError, setAddError] = useState<string | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  const active = fields.filter(f => f.active)
  const archived = fields.filter(f => !f.active)
  const namesExcept = (id: string | null) =>
    fields.filter(f => f.id !== id).map(f => f.name)

  const closeAdd = () => {
    setAdding(false)
    setAddForm(EMPTY)
    setAddError(null)
  }

  const handleAdd = async () => {
    const data: FieldData = { name: addForm.name.trim(), type: addForm.type, config: toConfig(addForm) }
    const invalid = validateField(data, namesExcept(null))
    if (invalid) { setAddError(invalid); return }
    setAddError(null)
    const error = await onAdd(data)
    if (error) { setAddError(error); return }
    closeAdd()
  }

  const startEdit = (f: CustomField) => {
    closeAdd()
    setEditId(f.id)
    setEditForm(toFormValues(f))
    setEditError(null)
  }

  const applyEdit = async (data: FieldData) => {
    if (!editId) return
    const error = await onUpdate(editId, { ...data, show_in_charts: editForm.show_in_charts })
    if (error) { setEditError(error); return }
    setEditId(null)
  }

  const handleSaveEdit = () => {
    if (!editId) return
    const original = fields.find(f => f.id === editId)
    if (!original) return
    const data: FieldData = { name: editForm.name.trim(), type: editForm.type, config: toConfig(editForm) }
    const invalid = validateField(data, namesExcept(editId))
    if (invalid) { setEditError(invalid); return }
    setEditError(null)
    if (original.type !== data.type && !isCompatibleTypeChange(original.type, data.type)) {
      setConfirm({
        title: `Change ${original.name} to ${TYPE_LABELS[data.type]}?`,
        message: "Past values that don't match the new type will be hidden from charts (they stay in your history).",
        confirmLabel: 'Change type',
        action: () => applyEdit(data),
      })
      return
    }
    void applyEdit(data)
  }

  const handleArchive = (f: CustomField) => {
    setConfirm({
      title: `Archive ${f.name}?`,
      message: 'Its history is kept and it can be restored later.',
      confirmLabel: 'Archive',
      action: async () => {
        setListError(null)
        const error = await onArchive(f.id)
        if (error) setListError(error)
        else setEditId(null)
      },
    })
  }

  const handleDelete = (f: CustomField) => {
    setConfirm({
      title: `Delete ${f.name} forever?`,
      message: 'This permanently deletes it and every answer you logged for it. This cannot be undone.',
      confirmLabel: 'Delete forever',
      action: async () => {
        setListError(null)
        const error = await onDelete(f.id)
        if (error) setListError(error)
      },
    })
  }

  const handleMove = async (f: CustomField, direction: -1 | 1) => {
    setListError(null)
    const error = await onMove(f.id, direction)
    if (error) setListError(error)
  }

  const handleReactivate = async (f: CustomField) => {
    setListError(null)
    const error = await onReactivate(f.id)
    if (error) setListError(error)
  }

  const moveClass = 'grid size-11 place-items-center disabled:opacity-30'

  return (
    <Sheet title="Edit what you track" onClose={onClose}>
      {active.map((f, i) =>
        editId === f.id ? (
          <FieldForm
            key={f.id}
            values={editForm}
            onChange={setEditForm}
            error={editError}
            submitLabel="Save changes"
            onSubmit={handleSaveEdit}
            onCancel={() => setEditId(null)}
            onArchive={() => handleArchive(f)}
          />
        ) : (
          <div key={f.id} className="flex min-h-[60px] items-center border-b border-line">
            <div className="min-w-0 flex-1 py-2">
              <p className="break-words font-semibold">{f.name}</p>
              <p className="text-[15px] text-muted">{TYPE_LABELS[f.type]}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleMove(f, -1)}
              disabled={i === 0}
              aria-label={`Move ${f.name} up`}
              className={moveClass}
            >
              <ChevronUp className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => void handleMove(f, 1)}
              disabled={i === active.length - 1}
              aria-label={`Move ${f.name} down`}
              className={moveClass}
            >
              <ChevronDown className="size-5" />
            </button>
            <button type="button" onClick={() => startEdit(f)} aria-label={`Edit ${f.name}`} className={`ml-2 min-h-11 ${linkText}`}>
              Edit
            </button>
          </div>
        )
      )}
      {listError && <p role="alert" className="mt-3 text-danger">Couldn't save: {listError}</p>}

      {adding ? (
        <FieldForm
          values={addForm}
          onChange={setAddForm}
          error={addError}
          submitLabel="Add"
          onSubmit={() => void handleAdd()}
          onCancel={closeAdd}
        />
      ) : (
        <button
          type="button"
          onClick={() => { setEditId(null); setAdding(true) }}
          className={`mt-3 min-h-11 ${linkText}`}
        >
          Add something to track
        </button>
      )}

      {archived.length > 0 && (
        <section className="pt-6">
          <h3 className="text-lg font-semibold">Archived</h3>
          {archived.map(f => (
            <div key={f.id} className="flex min-h-[60px] flex-wrap items-center gap-x-5 border-b border-line">
              <p className="min-w-0 flex-1 break-words py-2 text-muted">{f.name}</p>
              <button type="button" onClick={() => void handleReactivate(f)} className={`min-h-11 ${linkText}`}>Restore</button>
              <button type="button" onClick={() => handleDelete(f)} className={`${btnQuiet} !text-danger`}>Delete forever</button>
            </div>
          ))}
        </section>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onConfirm={() => {
            const { action } = confirm
            setConfirm(null)
            void action()
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </Sheet>
  )
}
