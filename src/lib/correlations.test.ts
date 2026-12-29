import { describe, it, expect } from 'vitest'
import type { CustomField, DailyLog, FieldValue } from './database.types'
import { buildComparisons, compareGroups, median, type Point } from './correlations'

const p = (x: number, y: number): Point => ({ x, y })

describe('median', () => {
  it('returns the middle value for odd counts and the mean of middles for even', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([1, 2, 3, 4])).toBe(2.5)
    expect(median([5])).toBe(5)
  })
})

describe('compareGroups', () => {
  const points = [p(1, 8), p(1, 6), p(1, 7), p(0, 4), p(0, 5), p(0, 3)]

  it('averages each side of the split to 1 decimal', () => {
    const r = compareGroups(points, pt => pt.x === 1, 'Yes', 'No')
    expect(r.groupA).toEqual({ label: 'Yes', avg: 7, count: 3 })
    expect(r.groupB).toEqual({ label: 'No', avg: 4, count: 3 })
    expect(r.hasEnoughData).toBe(true)
  })

  it('needs minPoints on both sides', () => {
    const r = compareGroups(points.slice(0, 4), pt => pt.x === 1, 'Yes', 'No')
    expect(r.hasEnoughData).toBe(false)
  })
})

describe('buildComparisons', () => {
  const field = (over: Partial<CustomField>): CustomField => ({
    id: 'm', user_id: 'u1', name: 'Mood', type: 'slider', config: {}, sort_order: 0,
    active: true, show_in_charts: true, created_at: '', ...over,
  })
  const mood = field({})
  const walked = field({ id: 'w', name: 'Walked', type: 'toggle' })
  const energy = field({ id: 'e', name: 'Energy' })
  const date = (i: number) => `2026-06-0${i + 1}`
  const series = (field_id: string, xs: FieldValue['value'][]): FieldValue[] =>
    xs.map((value, i) => ({ id: field_id + i, user_id: 'u1', field_id, date: date(i), value, created_at: '' }))
  const moods = series('m', [8, 8, 8, 4, 4, 4])

  it('compares mood, even when another slider comes first', () => {
    const [c] = buildComparisons([energy, mood, walked], [...moods, ...series('w', [true, true, true, false, false, false])], [], mood)
    expect(c.high).toEqual({ label: 'Walked: yes', avg: 8, count: 3 })
    expect(c.low).toEqual({ label: 'Walked: no', avg: 4, count: 3 })
  })
  it('splits numbers at the middle and sleep at 7 hours, in plain words', () => {
    const logs = [8, 8, 8, 5, 5, 5].map((sleep_hours, i) => ({ date: date(i), sleep_hours, sleep_quality: null }) as DailyLog)
    const found = buildComparisons([mood, energy], [...moods, ...series('e', [6, 6, 6, 2, 2, 2])], logs, mood)
    expect(found.map(c => [c.high.label, c.low.label])).toEqual([
      ['Energy 4 or more', 'Energy under 4'], ['Slept 7 hours or more', 'Slept under 7 hours'],
    ])
  })
  it('needs 3 days on each side, and a mood field', () => {
    const values = [...moods, ...series('w', [true, true, true, false, false])]
    expect(buildComparisons([mood, walked], values, [], mood)).toEqual([])
    expect(buildComparisons([walked], values, [], null)).toEqual([])
  })
})
