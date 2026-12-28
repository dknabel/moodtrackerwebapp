import { format, subDays } from 'date-fns'
import type { CustomField, DailyLog, FieldValue, Medication, MedicationLog } from './database.types'
import { displayValue, numericValue } from './fields'
import { scalePosition, sliderRange } from './moodScale'
import { formatHours } from './sleep'

export type TrackKind = 'mood' | 'line' | 'bar' | 'cell'

/** One row of the shared timeline, with a value (or null) for each day. */
export interface Track {
  id: string
  name: string
  kind: TrackKind
  min: number
  max: number
  values: (number | null)[]
  format: (value: number) => string
  /** Read out for a day without a value. */
  missing: string
  summary: string
}

interface TrackInput {
  days: string[]
  fields: CustomField[]
  moodField: CustomField | null
  values: FieldValue[]
  logs: DailyLog[]
  medications: Medication[]
  medLogs: MedicationLog[]
}

/** The last `count` dates including today, oldest first. */
export function lastDays(count: number, now: Date = new Date()): string[] {
  return Array.from({ length: count }, (_, i) => format(subDays(now, count - 1 - i), 'yyyy-MM-dd'))
}

/** Height of a scale answer from 0 to 1. The lowest answer is one step tall so it still shows. */
export function barSize(value: number, min: number, max: number): number {
  return scalePosition(value, min - 1, max)
}

/** An SVG path one unit wide per day and 100 tall, broken where a day has no value. */
export function linePath(values: (number | null)[], min: number, max: number): string {
  let path = ''
  let drawing = false
  values.forEach((v, i) => {
    if (v === null) { drawing = false; return }
    // The tiny stroke makes a day with no neighbours show as a dot.
    path += `${drawing ? 'L' : 'M'}${i + 0.5} ${Math.round((1 - scalePosition(v, min, max)) * 1000) / 10}h.001`
    drawing = true
  })
  return path
}

const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null)
const oneDecimal = (n: number) => String(Math.round(n * 10) / 10)

function average(values: (number | null)[], show = (n: number) => n.toFixed(1)): string {
  const list = known(values)
  return list.length ? `Average ${show(list.reduce((a, b) => a + b, 0) / list.length)}` : 'Nothing logged'
}

function count(values: (number | null)[]): string {
  const list = known(values)
  return list.length ? `${list.filter(v => v === 1).length} of ${list.length} days` : 'Nothing logged'
}

const barTop = (values: (number | null)[]) => Math.max(1, Math.ceil(Math.max(0, ...known(values))))

export function buildTracks({ days, fields, moodField, values, logs, medications, medLogs }: TrackInput): Track[] {
  const byField = new Map<string, Map<string, FieldValue['value']>>()
  for (const v of values) {
    const dates = byField.get(v.field_id) ?? new Map()
    dates.set(v.date, v.value)
    byField.set(v.field_id, dates)
  }
  const across = (f: CustomField) => days.map(d => numericValue(f, byField.get(f.id)?.get(d)))
  const charted = fields
    .filter(f => f.active && f.show_in_charts)
    .sort((a, b) => a.sort_order - b.sort_order)

  const tracks: Track[] = []
  const mood = charted.find(f => f.id === moodField?.id)
  if (mood) {
    const { min, max } = sliderRange(mood)
    const series = across(mood)
    tracks.push({
      id: mood.id, name: mood.name, kind: 'mood', min, max, values: series,
      format: v => `${v} of ${max}`, missing: 'Not set', summary: average(series),
    })
  }

  for (const f of charted) {
    if (f.id === moodField?.id) continue
    const series = across(f)
    if (known(series).length === 0) continue
    const base = { id: f.id, name: f.name, values: series, missing: 'Not set' }
    if (f.type === 'slider') {
      const { min, max } = sliderRange(f)
      tracks.push({ ...base, kind: 'line', min, max, format: v => `${v} of ${max}`, summary: average(series) })
    } else if (f.type === 'number') {
      tracks.push({ ...base, kind: 'bar', min: 0, max: barTop(series), format: v => displayValue(f, v), summary: average(series) })
    } else if (f.type === 'toggle') {
      tracks.push({ ...base, kind: 'cell', min: 0, max: 1, format: v => (v ? 'Yes' : 'No'), summary: count(series) })
    }
  }

  const logByDate = new Map(logs.map(l => [l.date, l]))
  const hours = days.map(d => logByDate.get(d)?.sleep_hours ?? null)
  if (known(hours).length) {
    tracks.push({
      id: 'sleep-hours', name: 'Sleep', kind: 'bar', min: 0, max: barTop(hours), values: hours,
      format: formatHours, missing: 'Not set', summary: average(hours, n => `${oneDecimal(n)} hours`),
    })
  }
  const quality = days.map(d => logByDate.get(d)?.sleep_quality ?? null)
  if (known(quality).length) {
    tracks.push({
      id: 'sleep-quality', name: 'Sleep quality', kind: 'line', min: 1, max: 5, values: quality,
      format: v => `${v} of 5`, missing: 'Not set', summary: average(quality),
    })
  }

  for (const m of medications.filter(m => m.active)) {
    const taken = new Map(medLogs.filter(l => l.medication_id === m.id).map(l => [l.date, l.taken]))
    const series = days.map(d => (taken.has(d) ? Number(taken.get(d)) : null))
    tracks.push({
      id: m.id, name: m.name, kind: 'cell', min: 0, max: 1, values: series,
      format: v => (v ? 'Taken' : 'Not taken'), missing: 'Not recorded', summary: count(series),
    })
  }
  return tracks
}

/** How many of the given days each tag was used on, most used first. */
export function countTags(field: CustomField, values: FieldValue[], days: string[]): { tag: string; count: number }[] {
  const shown = new Set(days)
  const counts = new Map<string, number>()
  for (const v of values) {
    if (v.field_id !== field.id || !shown.has(v.date) || !Array.isArray(v.value)) continue
    for (const tag of new Set(v.value)) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}
