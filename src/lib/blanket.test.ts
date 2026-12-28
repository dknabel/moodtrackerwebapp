import { describe, it, expect } from 'vitest'
import type { CustomField, DailyLog, FieldValue, FieldValueData, MedicationLog } from './database.types'
import { buildBlanketDays, groupByMonth, yearStart } from './blanket'

const field = (over: Partial<CustomField>): CustomField => ({
  id: 'm', user_id: 'u1', name: 'Mood', type: 'slider', config: { min: 1, max: 10 },
  sort_order: 0, active: true, show_in_charts: true, created_at: '', ...over,
})
const mood = field({})
const notes = field({ id: 'n', name: 'Notes', type: 'text', config: {}, sort_order: 2 })
const value = (date: string, field_id: string, v: FieldValueData): FieldValue =>
  ({ id: date + field_id, user_id: 'u1', field_id, date, value: v, created_at: '' })
const log = (date: string, over: Partial<DailyLog> = {}) =>
  ({ id: date, date, sleep_hours: null, sleep_quality: null, bedtime: null, wake_time: null, tonight_bedtime: null, ...over }) as DailyLog
const med = (date: string, taken: boolean): MedicationLog =>
  ({ id: date, user_id: 'u1', date, medication_id: 'a', taken, taken_at: null, created_at: '' })

const build = (over: Partial<Parameters<typeof buildBlanketDays>[0]> = {}) =>
  buildBlanketDays({
    from: '2026-06-01', to: '2026-06-05', logs: [], values: [], medLogs: [],
    fields: [mood, notes], moodField: mood, ...over,
  })

describe('buildBlanketDays', () => {
  it('lists days newest first, with gaps, and stops at the first entry', () => {
    const days = build({ values: [value('2026-06-02', 'm', 4), value('2026-06-04', 'm', 8)] })
    expect(days.map(d => [d.date, d.mood, d.logged])).toEqual([
      ['2026-06-05', null, false], ['2026-06-04', 8, true],
      ['2026-06-03', null, false], ['2026-06-02', 4, true],
    ])
  })
  it('is empty when nothing was ever logged', () => {
    expect(build()).toEqual([])
  })
  it('counts a day with only a medication taken or only sleep as logged', () => {
    const days = build({ medLogs: [med('2026-06-05', true)], logs: [log('2026-06-04', { sleep_hours: 7.5 })] })
    expect(days.map(d => d.logged)).toEqual([true, true])
    expect(days[0].medsTaken).toBe(1)
    expect(days[1].sleep).toBe('7.5 hours')
  })
  it('does not count an empty saved row or an unticked medication as logged', () => {
    expect(build({ logs: [log('2026-06-05', { bedtime: '23:00:00' })], medLogs: [med('2026-06-05', false)] })).toEqual([])
  })
  it('takes the note from the first written answer in field order', () => {
    const later = field({ id: 'g', name: 'Gratitude', type: 'text', config: {}, sort_order: 5 })
    const [day] = build({
      fields: [mood, later, notes],
      values: [value('2026-06-05', 'g', 'tea'), value('2026-06-05', 'n', 'river walk')],
    })
    expect(day.note).toBe('river walk')
    expect(day.items.map(i => [i.name, i.text])).toEqual([['Notes', 'river walk'], ['Gratitude', 'tea']])
  })
  it('leaves mood empty when there is no mood slider or the value is not a number', () => {
    expect(build({ moodField: null, values: [value('2026-06-05', 'm', 4)] })[0].mood).toBeNull()
    expect(build({ values: [value('2026-06-05', 'm', 'was a note')] })).toEqual([])
  })
})

describe('groupByMonth', () => {
  it('keeps order and separates the same month in different years', () => {
    const days = [{ date: '2026-01-01' }, { date: '2025-12-31' }, { date: '2025-01-05' }]
    expect(groupByMonth(days).map(g => [g.month, g.days.length])).toEqual([['2026-01', 1], ['2025-12', 1], ['2025-01', 1]])
  })
})

it('covers 365 days including today', () => {
  expect(yearStart(new Date(2026, 11, 28))).toBe('2025-12-29')
})
