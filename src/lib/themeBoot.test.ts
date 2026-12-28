import { afterEach, describe, expect, it, vi } from 'vitest'
import page from '../../index.html?raw'

// The script in index.html runs before the first paint, so it can't import app code.
const script = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1]

const boot = (saved: string | null, deviceDark: boolean) => {
  localStorage.clear()
  if (saved) localStorage.setItem('theme', saved)
  document.documentElement.className = ''
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: deviceDark } as MediaQueryList)
  new Function(script!)()
  return document.documentElement.classList.contains('dark')
}
afterEach(() => vi.restoreAllMocks())

describe('theme before first paint', () => {
  it.each([
    [null, true, true], [null, false, false], ['light', true, false], ['dark', false, true], ['nonsense', true, true],
  ])('saved %s on a device that is dark: %s gives dark: %s', (saved, device, expected) => {
    expect(boot(saved, device)).toBe(expected)
  })
})
