import { describe, it, expect } from 'vitest'
import { calculateSleepHours, hasSleepAnswer } from './sleep'

describe('calculateSleepHours', () => {
  it('calculates hours for a typical overnight sleep', () => {
    expect(calculateSleepHours('22:00', '06:00')).toBe(8)
  })

  it('calculates hours crossing midnight', () => {
    expect(calculateSleepHours('23:30', '07:00')).toBe(7.5)
  })

  it('handles fractional hours', () => {
    expect(calculateSleepHours('23:00', '06:20')).toBe(7.3)
  })

  it('returns 0 when bedtime equals wake time', () => {
    expect(calculateSleepHours('08:00', '08:00')).toBe(0)
  })
})

describe('hasSleepAnswer', () => {
  const none = { wake_time: null, sleep_hours: null, sleep_quality: null, tonight_bedtime: null }
  it('is false when nothing is filled in', () => expect(hasSleepAnswer(none)).toBe(false))
  it.each([{ wake_time: '07:00' }, { sleep_hours: 0 }, { sleep_quality: 3 }, { tonight_bedtime: '23:00' }])(
    'is true for %o', answer => expect(hasSleepAnswer({ ...none, ...answer })).toBe(true))
})
