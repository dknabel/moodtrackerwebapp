import { addDays, format, parseISO, subDays } from 'date-fns'
import type { CustomField, DailyLog, FieldValue, MedicationLog } from './database.types'
import { answerSummary, displayValue, numericValue } from './fields'
import { sleepSummary } from './sleep'

export interface BlanketDay {
  date: string
  mood: number | null
  /** The first written answer, shown on the row. */
  note: string
  logged: boolean
  sleep: string
  medsTaken: number
  /** Every answer except mood, in the person's field order. */
  items: { id: string; name: string; text: string }[]
}

interface BlanketInput {
  from: string
  to: string
  logs: DailyLog[]
  values: FieldValue[]
  medLogs: MedicationLog[]
  fields: CustomField[]
  moodField: CustomField | null
}

const DATE = 'yyyy-MM-dd'

/** First of the 365 days ending today. */
export const yearStart = (now: Date = new Date()): string => format(subDays(now, 364), DATE)

/** One entry per calendar day, newest first, going back to the first logged day. */
export function buildBlanketDays({ from, to, logs, values, medLogs, fields, moodField }: BlanketInput): BlanketDay[] {
  const ordered = [...fields].sort((a, b) => a.sort_order - b.sort_order)
  const logByDate = new Map(logs.map(l => [l.date, l]))
  const valuesByDate = new Map<string, Map<string, FieldValue['value']>>()
  for (const v of values) {
    const day = valuesByDate.get(v.date) ?? new Map()
    day.set(v.field_id, v.value)
    valuesByDate.set(v.date, day)
  }
  const takenByDate = new Map<string, number>()
  for (const l of medLogs) {
    if (l.taken) takenByDate.set(l.date, (takenByDate.get(l.date) ?? 0) + 1)
  }

  const days: BlanketDay[] = []
  for (let d = parseISO(from); format(d, DATE) <= to; d = addDays(d, 1)) {
    const date = format(d, DATE)
    const answers = valuesByDate.get(date)
    const log = logByDate.get(date)
    const mood = moodField ? numericValue(moodField, answers?.get(moodField.id)) : null
    const items = ordered.flatMap(f => {
      const value = answers?.get(f.id)
      if (value === undefined || f.id === moodField?.id) return []
      const text = f.type === 'text' ? displayValue(f, value).trim() : answerSummary(f, value)
      return text ? [{ id: f.id, name: f.name, text, written: f.type === 'text' }] : []
    })
    const sleep = log
      ? sleepSummary({
          bedtime: '',
          wake_time: log.wake_time?.slice(0, 5) ?? '',
          sleep_hours: log.sleep_hours,
          sleep_quality: log.sleep_quality,
          tonight_bedtime: log.tonight_bedtime?.slice(0, 5) ?? '',
        })
      : ''
    const medsTaken = takenByDate.get(date) ?? 0
    const logged = mood !== null || items.length > 0 || sleep !== '' || medsTaken > 0
    if (!logged && days.length === 0) continue
    days.push({
      date, mood, logged, sleep, medsTaken,
      note: items.find(i => i.written)?.text ?? '',
      items: items.map(({ id, name, text }) => ({ id, name, text })),
    })
  }
  return days.reverse()
}

/** Splits days into months, keeping their order. `month` is yyyy-MM. */
export function groupByMonth<T extends { date: string }>(days: T[]): { month: string; days: T[] }[] {
  const groups: { month: string; days: T[] }[] = []
  for (const day of days) {
    const month = day.date.slice(0, 7)
    const last = groups.at(-1)
    if (last?.month === month) last.days.push(day)
    else groups.push({ month, days: [day] })
  }
  return groups
}
