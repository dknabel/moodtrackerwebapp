import { useLayoutEffect, useRef } from 'react'

/** Keeps a full-screen element inside the part of the screen the on-screen
 * keyboard leaves visible. iPhones slide the page up behind the clock instead
 * of shrinking it, which CSS alone can't see. Attach the returned ref to an
 * absolutely positioned element inside a `fixed inset-0` one. */
export function useVisibleArea() {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!view) return

    const place = () => {
      const area = ref.current
      if (!area) return
      // Zoomed in, the visible part is just where the person is looking.
      const zoomed = view.scale > 1.01
      area.style.top = zoomed ? '' : `${view.offsetTop}px`
      area.style.height = zoomed ? '' : `${view.height}px`
    }
    const resize = () => {
      place()
      const focused = document.activeElement
      if (focused && ref.current?.contains(focused)) focused.scrollIntoView({ block: 'nearest' })
    }

    place()
    view.addEventListener('resize', resize)
    view.addEventListener('scroll', place)
    return () => {
      view.removeEventListener('resize', resize)
      view.removeEventListener('scroll', place)
    }
  }, [])

  return ref
}
