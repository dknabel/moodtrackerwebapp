import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useTheme } from '../../hooks/useTheme'
import { groupByMonth } from '../../lib/blanket'
import type { CustomField } from '../../lib/database.types'
import { moodStyle, sliderRange } from '../../lib/moodScale'

interface YearBlanketProps {
  /** Newest first, without missing dates. */
  days: { date: string; mood: number | null }[]
  moodField: CustomField
}

const ROW = 2
/** Months with fewer days than this have no room for their label. */
const LABEL_DAYS = 8

export function YearBlanket({ days, moodField }: YearBlanketProps) {
  const { isDark } = useTheme()
  const navigate = useNavigate()
  const [picked, setPicked] = useState<string | null>(null)
  const pointer = useRef('')

  const { max } = sliderRange(moodField)
  const moods = days.flatMap(d => (d.mood === null ? [] : [d.mood]))
  const average = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null
  const day = days.find(d => d.date === picked)
  const dateAt = (e: React.SyntheticEvent) => (e.target as HTMLElement).dataset.date

  const pick = (e: React.PointerEvent) => {
    pointer.current = e.pointerType
    const date = dateAt(e)
    if (date) setPicked(date)
  }

  return (
    <div>
      <p className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-muted">
        {day ? (
          <>
            <span>
              {`${format(parseISO(day.date), 'EEEE, MMMM d')}, ${day.mood === null ? 'no mood' : `${day.mood} of ${max}`}`}
            </span>
            <Link to={`/log/${day.date}`} className="text-ink underline underline-offset-4 desk:hidden">Open this day</Link>
          </>
        ) : (
          <span>
            <span className="hidden desk:inline">Point at a row to see the day.</span>
            <span className="desk:hidden">Touch a row to see the day.</span>
          </span>
        )}
      </p>
      <div className="grid grid-cols-[44px_1fr]">
        <div aria-hidden="true" className="text-sm leading-none text-muted">
          {groupByMonth(days).map(g => (
            <div key={g.month} style={{ height: g.days.length * ROW }}>
              {g.days.length >= LABEL_DAYS && format(parseISO(`${g.month}-01`), 'MMM')}
            </div>
          ))}
        </div>
        <div
          role="img"
          aria-label={`One thin row for each day, coloured by mood. ${moods.length} ${moods.length === 1 ? 'day' : 'days'} with a mood${average === null ? '' : `, average ${average.toFixed(1)} of ${max}`}.`}
          className="cursor-pointer touch-pan-y"
          onPointerDown={pick}
          onPointerMove={pick}
          onClick={e => {
            const date = dateAt(e)
            // Rows are too thin to aim at with a finger, so touch only reads out.
            if (date && pointer.current !== 'touch') navigate(`/log/${date}`)
          }}
        >
          {days.map(d => (
            <div
              key={d.date}
              data-date={d.date}
              style={{ height: ROW, ...(d.mood === null ? {} : moodStyle(d.mood, moodField, isDark)) }}
              className={`${d.mood === null ? '' : 'bg-(--mood)'} ${d.date === picked ? 'outline-2 outline-ink' : ''}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
