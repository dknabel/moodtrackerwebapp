import { describe, it, expect } from 'vitest'
import type { CustomField, DailyLog, FieldValue, FieldValueData, Medication, MedicationLog } from './database.types'
import { barSize, buildTracks, countTags, lastDays, linePath } from './timeline'

const field = (over: Partial<CustomField>): CustomField => ({
  id: 'm', user_id: 'u1', name: 'Mood', type: 'slider', config: { min: 1, max: 10 },
  sort_order: 0, active: true, show_in_charts: true, created_at: '', ...over,
})
const mood = field({})
const days = ['2026-06-22', '2026-06-23', '2026-06-24']
const value = (date: string, field_id: string, v: FieldValueData): FieldValue =>
  ({ id: date + field_id, user_id: 'u1', field_id, date, value: v, created_at: '' })
const med: Medication = { id: 'a', user_id: 'u1', name: 'Vitamin D', dose: '', scheduled_time: null, active: true, created_at: '' }
const medLog = (date: string, taken: boolean): MedicationLog =>
  ({ id: date, user_id: 'u1', date, medication_id: 'a', taken, taken_at: null, created_at: '' })
const build = (over: Partial<Parameters<typeof buildTracks>[0]> = {}) =>
  buildTracks({ days, fields: [mood], moodField: mood, values: [], logs: [], medications: [], medLogs: [], ...over })

describe('lastDays', () => {
  it.each([7, 30, 90])('covers exactly %d days ending today', count => {
    const list = lastDays(count, new Date(2026, 5, 24, 23, 59))
    expect(list).toHaveLength(count)
    expect(list.at(-1)).toBe('2026-06-24')
    expect(new Set(list).size).toBe(count)
  })
  it('does not skip or repeat a day when the clocks change', () => {
    expect(lastDays(3, new Date(2026, 2, 9, 0, 30))).toEqual(['2026-03-07', '2026-03-08', '2026-03-09'])
  })
})

describe('barSize', () => {
  it.each([
    [1, 1, 10, 0.1], [10, 1, 10, 1], [-5, -5, 5, 1 / 11], [5, -5, 5, 1], [0, 0, 100, 1 / 101], [200, 0, 100, 1],
  ])('sizes %d on %d to %d so the lowest answer still shows', (v, min, max, expected) => {
    expect(barSize(v, min, max)).toBeCloseTo(expected)
  })
})

describe('linePath', () => {
  it('breaks the line at days without an answer', () => {
    expect(linePath([1, 10, null, 1], 1, 10)).toBe('M0.5 100h.001L1.5 0h.001M3.5 100h.001')
  })
})

describe('buildTracks', () => {
  it('lines every row up with the same days and leaves gaps empty', () => {
    const [track] = build({ values: [value(days[0], 'm', 4), value(days[2], 'm', 7), value('2026-01-01', 'm', 1)] })
    expect(track).toMatchObject({ kind: 'mood', values: [4, null, 7], summary: 'Average 5.5' })
    expect(track.format(7)).toBe('7 of 10')
  })
  it('puts mood first, then fields in order, sleep, then medications', () => {
    const energy = field({ id: 'e', name: 'Energy', sort_order: 2 })
    const meals = field({ id: 'f', name: 'Meals', type: 'number', config: { unit: 'meals' }, sort_order: 1 })
    const walked = field({ id: 'w', name: 'Walked', type: 'toggle', config: {}, sort_order: 3 })
    const tracks = build({
      fields: [energy, walked, mood, meals], medications: [med], medLogs: [medLog(days[1], false)],
      values: [value(days[0], 'e', 3), value(days[0], 'f', 6), value(days[0], 'w', true), value(days[1], 'w', false)],
      logs: [{ date: days[0], sleep_hours: 7.5, sleep_quality: 4 } as DailyLog],
    })
    expect(tracks.map(t => [t.name, t.kind])).toEqual([
      ['Mood', 'mood'], ['Meals', 'bar'], ['Energy', 'line'], ['Walked', 'cell'],
      ['Sleep', 'bar'], ['Sleep quality', 'line'], ['Vitamin D', 'cell'],
    ])
    expect(tracks[1]).toMatchObject({ min: 0, max: 6 })
    expect(tracks[3].summary).toBe('1 of 2 days')
    expect(tracks[4].summary).toBe('Average 7.5 hours')
    expect(tracks[6].values).toEqual([null, 0, null])
    expect(tracks[6].format(0)).toBe('Not taken')
  })
  it('leaves out hidden, archived, written, tag and empty fields', () => {
    const tracks = build({
      fields: [
        mood, field({ id: 'h', name: 'Hidden', show_in_charts: false }), field({ id: 'o', name: 'Old', active: false }),
        field({ id: 't', name: 'Notes', type: 'text' }), field({ id: 'g', name: 'Tags', type: 'tags' }), field({ id: 'z', name: 'Empty' }),
      ],
      values: ['h', 'o'].map(id => value(days[0], id, 5)),
    })
    expect(tracks.map(t => t.name)).toEqual(['Mood'])
    expect(tracks[0].summary).toBe('Nothing logged')
  })
  it('starts at the next measure when there is no mood slider', () => {
    const walked = field({ id: 'w', name: 'Walked', type: 'toggle', config: {} })
    expect(build({ fields: [walked], moodField: null, values: [value(days[0], 'w', true)] }).map(t => t.name)).toEqual(['Walked'])
  })
})

describe('countTags', () => {
  it('counts each tag, most used first, within the days shown', () => {
    const tags = field({ id: 'g', type: 'tags', config: {} })
    expect(countTags(tags, [
      value(days[0], 'g', ['Work', 'Rest']), value(days[1], 'g', ['Rest']), value('2025-01-01', 'g', ['Old']), value(days[2], 'g', 'bad'),
    ], days)).toEqual([{ tag: 'Rest', count: 2 }, { tag: 'Work', count: 1 }])
  })
})
