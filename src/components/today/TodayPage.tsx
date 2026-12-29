import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useParams, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { format, subDays, addDays, parseISO, isValid } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useDailyLog } from '../../hooks/useDailyLog'
import { useFields } from '../../hooks/useFields'
import { useFieldValues } from '../../hooks/useFieldValues'
import { useIsDesktop } from '../../hooks/useIsDesktop'
import { useMedications } from '../../hooks/useMedications'
import { useTheme } from '../../hooks/useTheme'
import type { CustomField, DailyLog, DailyLogUpdate, FieldAnswer, FieldValueData } from '../../lib/database.types'
import { answerSummary, emptyFieldValue } from '../../lib/fields'
import { findMoodField, moodStyle } from '../../lib/moodScale'
import { sleepSummary, type SleepValues } from '../../lib/sleep'
import { linkText } from '../../lib/styles'
import { MoreMenu, type EditScreen } from '../layout/MoreMenu'
import { Skeleton } from '../ui/Skeleton'
import { AnswerRow } from './AnswerRow'
import { FieldControl } from './FieldControl'
import { ManageFieldsModal } from './ManageFieldsModal'
import { ManageMedsModal } from './ManageMedsModal'
import { MedsRow } from './MedsRow'
import { MoodPicker } from './MoodPicker'
import { SaveNotice } from './SaveNotice'
import { SleepControl } from './SleepControl'
import { YearAside } from './YearAside'

function todayStr() {
  return format(new Date(), 'yyyy-MM-dd')
}

function isValidDateParam(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const parsed = parseISO(s)
  return isValid(parsed) && format(parsed, 'yyyy-MM-dd') === s
}

const arrowClass = 'grid size-11 shrink-0 place-items-center disabled:opacity-35'

interface FormState extends SleepValues {
  fieldValues: Record<string, FieldAnswer>
}

const toSleepData = (f: FormState): DailyLogUpdate => ({
  bedtime: f.bedtime || null,
  wake_time: f.wake_time || null,
  sleep_hours: f.sleep_hours,
  sleep_quality: f.sleep_quality,
  tonight_bedtime: f.tonight_bedtime || null,
})

function initialForm(
  log: DailyLog | null,
  autoBedtime: string,
  fields: CustomField[],
  values: Record<string, FieldValueData>
): FormState {
  const fieldValues: Record<string, FieldAnswer> = {}
  for (const f of fields) fieldValues[f.id] = values[f.id] ?? emptyFieldValue(f.type)
  return {
    bedtime: log?.bedtime?.slice(0, 5) || autoBedtime,
    wake_time: log?.wake_time?.slice(0, 5) ?? '',
    sleep_hours: log?.sleep_hours ?? null,
    sleep_quality: log?.sleep_quality ?? null,
    tonight_bedtime: log?.tonight_bedtime?.slice(0, 5) ?? '',
    fieldValues,
  }
}

export function TodayPage() {
  const { date: dateParam } = useParams<{ date?: string }>()
  const paramValid = dateParam == null || isValidDateParam(dateParam)
  const date = dateParam != null && paramValid ? dateParam : todayStr()
  const yesterday = format(subDays(parseISO(date), 1), 'yyyy-MM-dd')

  const { log, loading, error, save } = useDailyLog(date)
  const { log: yesterdayLog, loading: yesterdayLoading } = useDailyLog(yesterday)
  const {
    fields, activeFields, loading: fieldsLoading, error: fieldsError,
    addField, updateField, archiveField, reactivateField, deleteField, moveField,
  } = useFields()
  const { values, loading: valuesLoading, error: valuesError, saveAll } = useFieldValues(date)
  const meds = useMedications()

  // More opens the edit screens by navigating here with this state.
  const navigate = useNavigate()
  const { pathname, state } = useLocation()
  const editing = (state as { edit?: EditScreen } | null)?.edit
  const edit = (screen: EditScreen | null) =>
    navigate(pathname, { replace: true, state: screen && { edit: screen } })

  if (!paramValid) {
    return <Navigate to="/" replace />
  }

  if (loading || yesterdayLoading || fieldsLoading || valuesLoading) {
    return (
      <div role="status" aria-label="Loading">
        <Skeleton className="h-40" />
        <div className="px-5 desk:max-w-[440px]">
          <Skeleton className="mt-10 h-[76px]" />
          {[0, 1, 2, 3].map(i => <Skeleton key={i} className="mt-6 h-8" />)}
        </div>
      </div>
    )
  }

  const loadError = error ?? fieldsError ?? valuesError
  if (loadError) {
    return <p role="alert" className="px-5 py-12 text-danger">Couldn't load this day: {loadError}. Check your connection and reload.</p>
  }

  const autoBedtime = yesterdayLog?.tonight_bedtime?.slice(0, 5) ?? ''

  return (
    <>
      <LogForm
        key={date}
        date={date}
        fields={activeFields}
        initial={initialForm(log, autoBedtime, activeFields, values)}
        save={save}
        saveValues={saveAll}
        renderMeds={(open, onToggle) => (
          <MedsRow
            date={date}
            medications={meds.medications}
            loading={meds.loading}
            error={meds.error}
            open={open}
            onToggle={onToggle}
            onEdit={() => edit('meds')}
          />
        )}
        onEditFields={() => edit('fields')}
      />
      {editing === 'fields' && (
        <ManageFieldsModal
          fields={fields}
          onAdd={addField}
          onUpdate={updateField}
          onArchive={archiveField}
          onReactivate={reactivateField}
          onDelete={deleteField}
          onMove={moveField}
          onClose={() => edit(null)}
        />
      )}
      {editing === 'meds' && (
        <ManageMedsModal
          medications={meds.medications}
          onAdd={meds.addMedication}
          onUpdate={meds.updateMedication}
          onDeactivate={meds.deactivateMedication}
          onClose={() => edit(null)}
        />
      )}
    </>
  )
}

interface LogFormProps {
  date: string
  fields: CustomField[]
  initial: FormState
  save: (values: DailyLogUpdate) => Promise<{ error: string | null }>
  saveValues: (values: Record<string, FieldAnswer>) => Promise<{ error: string | null }>
  renderMeds: (open: boolean, onToggle: () => void) => React.ReactNode
  onEditFields: () => void
}

type SaveStatusKind = 'idle' | 'saving' | 'saved' | 'error'

function LogForm({ date, fields, initial, save, saveValues, renderMeds, onEditFields }: LogFormProps) {
  const [form, setForm] = useState<FormState>(initial)
  const [status, setStatus] = useState<SaveStatusKind>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [openRow, setOpenRow] = useState<string | null>(null)
  const { isDark } = useTheme()
  const isDesktop = useIsDesktop()

  const formRef = useRef(form)
  const dirtyRef = useRef(false)
  const chainRef = useRef<Promise<void>>(Promise.resolve())
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const savedRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Keep refs in sync with the latest render's values. Assigning during
  // render itself is disallowed (react-hooks/refs), so this runs as an
  // effect after each commit instead; nothing reads these refs
  // synchronously within the same render.
  useEffect(() => {
    formRef.current = form
  })

  const runSave = () => {
    dirtyRef.current = false
    chainRef.current = chainRef.current.then(async () => {
      setStatus('saving')
      setSaveError(null)
      const snapshot = formRef.current
      const [logRes, valuesRes] = await Promise.all([
        save(toSleepData(snapshot)),
        saveValues(snapshot.fieldValues),
      ])
      const error = logRes.error ?? valuesRes.error
      if (error) {
        setSaveError(error)
        setStatus('error')
      } else {
        setStatus('saved')
        clearTimeout(savedRef.current)
        savedRef.current = setTimeout(() => setStatus(s => (s === 'saved' ? 'idle' : s)), 2000)
      }
    }).catch(err => {
      setSaveError(err instanceof Error ? err.message : String(err))
      setStatus('error')
    })
  }
  const runSaveRef = useRef(runSave)
  useEffect(() => {
    runSaveRef.current = runSave
  })

  const navigate = useNavigate()
  const goTo = (d: string) => navigate(d === todayStr() ? '/' : `/log/${d}`)
  const prevDay = format(subDays(parseISO(date), 1), 'yyyy-MM-dd')
  const nextDay = format(addDays(parseISO(date), 1), 'yyyy-MM-dd')

  const update = (updater: (f: FormState) => FormState) => {
    setForm(updater)
    dirtyRef.current = true
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => runSaveRef.current(), 1000)
  }

  // Flush any pending save when the form unmounts (navigation, date switch).
  useEffect(
    () => () => {
      clearTimeout(debounceRef.current)
      clearTimeout(savedRef.current)
      if (dirtyRef.current) runSaveRef.current()
    },
    []
  )

  const isToday = date === todayStr()
  const valueOf = (f: CustomField) => form.fieldValues[f.id] ?? emptyFieldValue(f.type)
  const setValue = (f: CustomField, value: FieldAnswer) =>
    update(prev => ({ ...prev, fieldValues: { ...prev.fieldValues, [f.id]: value } }))

  const moodField = findMoodField(fields)
  const moodAnswer = moodField && valueOf(moodField)
  const mood = typeof moodAnswer === 'number' ? moodAnswer : null
  const moodLook: CSSProperties | undefined =
    moodField && mood !== null ? moodStyle(mood, moodField, isDark) : undefined

  const row = (id: string) => ({
    open: openRow === id,
    onToggle: () => setOpenRow(prev => (prev === id ? null : id)),
  })

  return (
    <div className="desk:grid desk:grid-cols-[440px_minmax(0,1fr)] desk:gap-14">
      <div>
      <header
        style={moodLook}
        className={`px-5 pb-6 pt-2 transition-colors duration-300 ${moodLook ? 'mood-fill' : ''}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="-ml-3 flex min-w-0 items-center">
            <button type="button" onClick={() => goTo(prevDay)} aria-label="Previous day" className={arrowClass}>
              <ChevronLeft className="size-5" />
            </button>
            <div className="relative min-w-0 rounded has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-current">
              <span className="block truncate text-base">
                {format(parseISO(date), date.slice(0, 4) === todayStr().slice(0, 4) ? 'EEEE, MMMM d' : 'EEE, MMM d, yyyy')}
              </span>
              <input
                type="date"
                aria-label="Choose date"
                value={date}
                max={todayStr()}
                onChange={e => { if (e.target.value) goTo(e.target.value) }}
                className="absolute -inset-y-2.5 inset-x-0 w-full cursor-pointer opacity-0"
              />
            </div>
            <button type="button" onClick={() => goTo(nextDay)} aria-label="Next day" disabled={isToday} className={arrowClass}>
              <ChevronRight className="size-5" />
            </button>
          </div>
          <div className="shrink-0 desk:hidden"><MoreMenu /></div>
        </div>
        <div className="flex min-h-11 items-center justify-between text-[15px]">
          {isToday ? <span /> : (
            <button type="button" onClick={() => goTo(todayStr())} className="min-h-11 underline underline-offset-4">
              Back to today
            </button>
          )}
          <span aria-live="polite">{status === 'saving' ? 'Saving' : status === 'saved' ? 'Saved' : ''}</span>
        </div>
        <h1 className="text-[38px] font-semibold leading-[1.05] tracking-[-0.02em]">
          {isToday ? 'How was today?' : 'How was this day?'}
        </h1>
      </header>

      {moodField && (
        <div className="mt-3">
          <MoodPicker field={moodField} value={mood} onChange={v => setValue(moodField, v)} />
        </div>
      )}

      <div className="px-5 pb-10 pt-3">
        {fields.filter(f => f.id !== moodField?.id).map(f => (
          <AnswerRow key={f.id} label={f.name} summary={answerSummary(f, valueOf(f))} {...row(f.id)}>
            <FieldControl field={f} value={valueOf(f)} onChange={v => setValue(f, v)} />
          </AnswerRow>
        ))}
        <AnswerRow label="Sleep" summary={sleepSummary(form)} {...row('sleep')}>
          <SleepControl
            values={{
              bedtime: form.bedtime,
              wake_time: form.wake_time,
              sleep_hours: form.sleep_hours,
              sleep_quality: form.sleep_quality,
              tonight_bedtime: form.tonight_bedtime,
            }}
            onChange={v => update(prev => ({ ...prev, ...v }))}
          />
        </AnswerRow>
        {renderMeds(row('meds').open, row('meds').onToggle)}
        <button type="button" onClick={onEditFields} className={`mt-4 min-h-11 ${linkText}`}>
          Edit what you track
        </button>
      </div>

      </div>
      {isDesktop && moodField && <YearAside moodField={moodField} date={date} mood={mood} />}
      {status === 'error' && <SaveNotice error={saveError} onRetry={runSave} />}
    </div>
  )
}
