import type { CustomField, DailyLog, FieldValue } from './database.types'
import { numericValue } from './fields'

export interface Point {
  x: number
  y: number
}

export interface ComparisonResult {
  groupA: { label: string; avg: number; count: number }
  groupB: { label: string; avg: number; count: number }
  hasEnoughData: boolean
}

export function median(nums: number[]): number {
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function compareGroups(
  points: Point[],
  splitFn: (p: Point) => boolean,
  labelA: string,
  labelB: string,
  minPoints = 3
): ComparisonResult {
  const groupA = points.filter(splitFn)
  const groupB = points.filter(p => !splitFn(p))

  const avg = (arr: Point[]) =>
    arr.length === 0
      ? 0
      : parseFloat((arr.reduce((sum, p) => sum + p.y, 0) / arr.length).toFixed(1))

  return {
    groupA: { label: labelA, avg: avg(groupA), count: groupA.length },
    groupB: { label: labelB, avg: avg(groupB), count: groupB.length },
    hasEnoughData: groupA.length >= minPoints && groupB.length >= minPoints,
  }
}

export interface Comparison {
  id: string
  high: ComparisonResult['groupA']
  low: ComparisonResult['groupB']
}

/** Average mood on two kinds of day, for every pair with enough days on both sides. */
export function buildComparisons(
  fields: CustomField[],
  values: FieldValue[],
  logs: DailyLog[],
  moodField: CustomField | null,
): Comparison[] {
  if (!moodField) return []
  const moodByDate = new Map<string, number>()
  for (const v of values) {
    const mood = v.field_id === moodField.id ? numericValue(moodField, v.value) : null
    if (mood !== null) moodByDate.set(v.date, mood)
  }

  const found: Comparison[] = []
  const compare = (
    id: string,
    days: { date: string; x: number | null }[],
    split: number | null,
    labels: (at: number) => [string, string],
  ) => {
    const points = days.flatMap(({ date, x }) =>
      x !== null && moodByDate.has(date) ? [{ x, y: moodByDate.get(date)! }] : [])
    if (points.length === 0) return
    const at = split ?? median(points.map(p => p.x))
    const [high, low] = labels(at)
    const result = compareGroups(points, p => p.x >= at, high, low)
    if (result.hasEnoughData) found.push({ id, high: result.groupA, low: result.groupB })
  }

  for (const f of fields) {
    if (f.id === moodField.id || (f.type !== 'slider' && f.type !== 'number' && f.type !== 'toggle')) continue
    const days = values
      .filter(v => v.field_id === f.id)
      .map(v => ({ date: v.date, x: numericValue(f, v.value) }))
    if (f.type === 'toggle') compare(f.id, days, 1, () => [`${f.name}: yes`, `${f.name}: no`])
    else compare(f.id, days, null, at => [`${f.name} ${at} or more`, `${f.name} under ${at}`])
  }
  compare('sleep-hours', logs.map(l => ({ date: l.date, x: l.sleep_hours })), 7,
    () => ['Slept 7 hours or more', 'Slept under 7 hours'])
  compare('sleep-quality', logs.map(l => ({ date: l.date, x: l.sleep_quality })), 3,
    () => ['Sleep quality 3 to 5', 'Sleep quality 1 or 2'])
  return found
}
