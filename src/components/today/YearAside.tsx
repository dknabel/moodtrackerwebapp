import { useMemo } from 'react'
import { format } from 'date-fns'
import { useFieldValuesBulk } from '../../hooks/useFieldValuesBulk'
import { buildBlanketDays, yearStart } from '../../lib/blanket'
import type { CustomField, FieldValue } from '../../lib/database.types'
import { sectionTitle } from '../../lib/styles'
import { YearBlanket } from '../history/YearBlanket'

interface YearAsideProps {
  moodField: CustomField
  /** The day being edited, so its row changes as a mood is picked. */
  date: string
  mood: number | null
}

/** The year blanket next to the entry on wide screens. */
export function YearAside({ moodField, date, mood }: YearAsideProps) {
  const to = useMemo(() => format(new Date(), 'yyyy-MM-dd'), [])
  const from = useMemo(() => yearStart(), [])
  const { values, loading, error } = useFieldValuesBulk(from, to, moodField.id)

  const days = useMemo(() => {
    const others = values.filter(v => v.date !== date)
    const current: FieldValue[] = mood === null
      ? []
      : [{ id: 'current', user_id: '', field_id: moodField.id, date, value: mood, created_at: '' }]
    return buildBlanketDays({
      from, to, logs: [], medLogs: [], fields: [moodField], moodField, values: [...others, ...current],
    })
  }, [from, to, values, date, mood, moodField])

  if (loading) return null

  return (
    <aside className="px-5 pt-16">
      <h2 className={sectionTitle}>Your last 12 months</h2>
      {error ? (
        <p className="mt-2 text-muted">Couldn't load your year: {error}</p>
      ) : days.length === 0 ? (
        <p className="mt-2 text-muted">Pick a mood to add your first row.</p>
      ) : (
        <YearBlanket days={days} moodField={moodField} />
      )}
    </aside>
  )
}
