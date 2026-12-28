import { useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { ThemeContext } from '../hooks/themeContext'

type Choice = 'light' | 'dark' | null

const savedChoice = (): Choice => {
  const saved = localStorage.getItem('theme')
  return saved === 'light' || saved === 'dark' ? saved : null
}

const deviceQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)')

/** Follows the device until the person picks light or dark themselves. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<Choice>(savedChoice)
  const [deviceDark, setDeviceDark] = useState(() => deviceQuery()?.matches ?? false)
  const isDark = choice ? choice === 'dark' : deviceDark

  useEffect(() => {
    const query = deviceQuery()
    if (!query) return
    const update = (e: MediaQueryListEvent) => setDeviceDark(e.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const toggle = useCallback(() => {
    const next = isDark ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    setChoice(next)
  }, [isDark])

  return <ThemeContext.Provider value={{ isDark, toggle }}>{children}</ThemeContext.Provider>
}
