import { useId } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import type { CustomField } from '../../lib/database.types'
import type { BlanketDay } from '../../lib/blanket'
import { moodStyle, sliderRange } from '../../lib/moodScale'

interface DayRowProps {
  day: BlanketDay
  moodField: CustomField | null
  isDark: boolean
  open: boolean
  onToggle: () => void
}

const rowClass =
  'grid min-h-[46px] w-full grid-cols-[30px_40px_minmax(0,1fr)_auto] items-center gap-2 px-5 text-left focus-visible:-outline-offset-4 focus-visible:outline-current'

export function DayRow({ day, moodField, isDark, open, onToggle }: DayRowProps) {
  const id = useId()
  const parsed = parseISO(day.date)
  const spoken = format(parsed, 'EEEE, MMMM d')
  const when = (
    <>
      <span className="tnum text-lg font-bold">{format(parsed, 'd')}</span>
      <span>{format(parsed, 'EEE')}</span>
    </>
  )

  if (!day.logged) {
    return (
      <Link to={`/log/${day.date}`} aria-label={`${spoken}, nothing logged. Open this day`} className={`${rowClass} text-muted`}>
        {when}
      </Link>
    )
  }

  const colored = moodField !== null && day.mood !== null
  const moodText = colored ? `${day.mood} of ${sliderRange(moodField).max}` : ''
  const details = [
    ...day.items,
    ...(day.sleep ? [{ id: 'sleep', name: 'Sleep', text: day.sleep }] : []),
    ...(day.medsTaken ? [{ id: 'meds', name: 'Medications taken', text: String(day.medsTaken) }] : []),
  ]

  return (
    <div
      style={colored ? moodStyle(day.mood!, moodField, isDark) : undefined}
      className={colored ? 'mood-fill' : 'border-b border-line'}
    >
      <button
        type="button"
        aria-label={[spoken, moodText, day.note].filter(Boolean).join(', ')}
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={rowClass}
      >
        {when}
        <span className="truncate">{day.note}</span>
        <span className="tnum text-lg font-bold">{day.mood}</span>
      </button>
      <div id={id} hidden={!open} className="pb-3 pl-[106px] pr-5 pt-0.5">
        {open && (
          <>
            <dl className="flex flex-col gap-1.5">
              {details.map(item => (
                <div key={item.id} className="break-words">
                  <dt className="inline font-semibold">{item.name} </dt>
                  <dd className="inline whitespace-pre-wrap">{item.text}</dd>
                </div>
              ))}
            </dl>
            <Link to={`/log/${day.date}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
              Open this day
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
