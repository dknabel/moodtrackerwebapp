import { describe, it, expect } from 'vitest'
import * as styles from './styles'

describe('shared styles', () => {
  it('never uses raw colours, only named tokens', () => {
    for (const value of Object.values(styles)) {
      expect(value).not.toMatch(/#[0-9a-f]{3,8}|(gray|slate|blue|red|orange)-\d/i)
    }
  })
  it('keeps touch targets at least 44px high', () => {
    for (const value of [styles.btnPrimary, styles.btnSecondary, styles.btnQuiet, styles.choice, styles.input]) {
      expect(value).toContain('min-h-11')
    }
  })
})
