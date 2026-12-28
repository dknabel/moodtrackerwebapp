import { describe, it, expect } from 'vitest'
import type { CustomField } from './database.types'
import { contrast, findMoodField, luminance, moodColor, moodStyle, scalePosition } from './moodScale'

const field = (over: Partial<CustomField>): CustomField => ({
  id: 'f1', user_id: 'u1', name: 'Mood', type: 'slider', config: { min: 1, max: 10 },
  sort_order: 0, active: true, show_in_charts: true, created_at: '', ...over,
})
const tenSteps = Array.from({ length: 10 }, (_, i) => i / 9)

describe('findMoodField', () => {
  it('prefers the slider named mood over an earlier slider', () => {
    const mood = field({ id: 'm', name: 'MOOD' })
    expect(findMoodField([field({ id: 'e', name: 'Energy' }), mood])).toBe(mood)
  })
  it('falls back to the first active slider', () => {
    const energy = field({ id: 'e', name: 'Energy' })
    expect(findMoodField([
      field({ id: 't', name: 'Notes', type: 'text' }), field({ id: 'm', active: false }), energy,
    ])).toBe(energy)
  })
  it('ignores something named mood that is not a slider', () => {
    expect(findMoodField([field({ type: 'text' })])).toBeNull()
  })
})

describe('scalePosition', () => {
  it.each([
    [1, 1, 10, 0], [10, 1, 10, 1], [50, 0, 100, 0.5], [0, -5, 5, 0.5],
    [14, 1, 10, 1], [-3, 1, 10, 0], [4, 4, 4, 0],
  ])('places %d on %d to %d at %d', (value, min, max, expected) => {
    expect(scalePosition(value, min, max)).toBe(expected)
  })
})

describe('moodColor', () => {
  it('uses the exact end colours in each theme', () => {
    expect(moodColor(0, false).background).toBe('#43284f')
    expect(moodColor(0, true).background).toBe('#69447d')
    expect(moodColor(0.25, false).background).toBe('#35618e')
    expect(moodColor(0.5, true).background).toBe('#4ba893')
    expect(moodColor(1, false).background).toBe('#f7c244')
  })
  it.each([['light', false], ['dark', true]] as const)('gets lighter with every step in %s', (_, dark) => {
    const levels = tenSteps.map(p => luminance(moodColor(p, dark).background))
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeGreaterThan(levels[i - 1])
  })
  it.each([['light', false], ['dark', true]] as const)('keeps text readable on every step in %s', (_, dark) => {
    for (const p of tenSteps) {
      const { background, text } = moodColor(p, dark)
      expect(contrast(background, text)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('moodStyle', () => {
  it('reads the range from the field', () => {
    expect(moodStyle(100, field({ config: { min: 0, max: 100 } }), false))
      .toMatchObject({ '--mood': '#f7c244', '--mood-text': '#20132a' })
  })
})
