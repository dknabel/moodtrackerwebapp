import { memo, useRef, useState, type CSSProperties } from 'react'
import { format, parseISO } from 'date-fns'
import { useTheme } from '../../hooks/useTheme'
import { moodVars, scalePosition } from '../../lib/moodScale'
import { btnQuiet } from '../../lib/styles'
import { barSize, linePath, type Track, type TrackKind } from '../../lib/timeline'

const HEIGHT: Record<TrackKind, number> = { mood: 130, line: 44, bar: 44, cell: 16 }

const gapFor = (days: number) => (days <= 7 ? 4 : days <= 30 ? 2 : 1)

const Marks = memo(function Marks({ track, isDark }: { track: Track; isDark: boolean }) {
  const { kind, min, max, values } = track
  if (kind === 'line') {
    return (
      <svg viewBox={`0 0 ${values.length} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <path
          d={linePath(values, min, max)}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-ink stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
        />
      </svg>
    )
  }
  return values.map((v, i) => {
    let look = ''
    let style: CSSProperties = { marginRight: gapFor(values.length) }
    if (kind === 'cell') {
      look = `h-full rounded-[2px] border ${v === null ? 'border-transparent' : v ? 'border-ink bg-ink' : 'border-muted'}`
    } else if (v !== null) {
      const size = kind === 'mood' ? barSize(v, min, max) : scalePosition(v, 0, max)
      style = { ...style, height: `${size * 100}%`, ...(kind === 'mood' ? moodVars(scalePosition(v, min, max), isDark) : {}) }
      look = kind === 'mood' ? 'mood-fill rounded-t-[3px]' : 'rounded-t-[2px] bg-muted'
    }
    return <div key={i} style={style} className={`min-w-0 flex-1 ${look}`} />
  })
})

/** Every measure on the same days. Pointing, dragging or arrow keys read out one day. */
export function Timeline({ days, tracks }: { days: string[]; tracks: Track[] }) {
  const { isDark } = useTheme()
  const [picked, setPicked] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const last = days.length - 1

  const pick = (e: React.PointerEvent) => {
    const box = ref.current?.querySelector('[data-area]')?.getBoundingClientRect()
    if (!box?.width) return
    const i = Math.floor(((e.clientX - box.left) / box.width) * days.length)
    setPicked(Math.min(last, Math.max(0, i)))
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (step !== undefined) setPicked(prev => Math.min(last, Math.max(0, (prev ?? days.length) + step)))
    else if (e.key === 'Home') setPicked(0)
    else if (e.key === 'End') setPicked(last)
    else if (e.key === 'Escape') setPicked(null)
    else return
    e.preventDefault()
  }

  const read = (t: Track) => {
    if (picked === null) return t.summary
    const v = t.values[picked]
    return v === null ? t.missing : t.format(v)
  }
  const when = picked === null ? `Last ${days.length} days` : format(parseISO(days[picked]), 'EEEE, MMMM d')

  return (
    <div>
      <div className="sticky top-[env(safe-area-inset-top)] z-10 flex min-h-11 items-center justify-between bg-ground">
        <p className={picked === null ? 'text-muted' : 'font-semibold'}>{when}</p>
        {picked !== null && (
          <button type="button" onClick={() => setPicked(null)} className={btnQuiet}>Show all days</button>
        )}
      </div>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Read one day"
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={(picked ?? last) + 1}
        aria-valuetext={`${when}. ${tracks.map(t => `${t.name} ${read(t)}`).join(', ')}`}
        onKeyDown={onKeyDown}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={e => { if (e.pointerType === 'mouse') setPicked(null) }}
        className="cursor-crosshair touch-pan-y select-none"
      >
        {tracks.map((t, i) => (
          <div key={t.id} className="pt-4">
            <div className="flex justify-between gap-3">
              <span className="min-w-0 break-words font-semibold">{t.name}</span>
              <span className={`tnum shrink-0 ${picked === null ? 'text-muted' : 'font-semibold'}`}>{read(t)}</span>
            </div>
            <div className="mt-1.5 grid grid-cols-[28px_minmax(0,1fr)]">
              <div aria-hidden="true" className="tnum flex flex-col justify-between text-[13px] leading-none text-muted">
                {t.kind !== 'cell' && <><span>{t.max}</span><span>{t.min}</span></>}
              </div>
              <div
                data-area
                style={{ height: HEIGHT[t.kind] }}
                className={`relative flex items-end ${t.kind === 'cell' ? '' : 'border-b border-line'}`}
              >
                <Marks track={t} isDark={isDark} />
                {picked !== null && (
                  <div
                    aria-hidden="true"
                    style={{ left: `${(picked / days.length) * 100}%`, width: `${100 / days.length}%` }}
                    className="pointer-events-none absolute -bottom-px -top-1 border-x border-ink bg-ink/15"
                  />
                )}
              </div>
            </div>
            {i === 0 && (
              <div aria-hidden="true" className="flex justify-between pl-7 pt-1.5 text-sm text-muted">
                <span>{format(parseISO(days[0]), 'MMM d')}</span>
                <span>Today</span>
              </div>
            )}
          </div>
        ))}
      </div>
      {tracks.some(t => t.kind === 'cell') && (
        <p className="mt-4 text-[15px] text-muted">
          Filled means yes or taken, outlined means no, and blank means nothing was recorded.
        </p>
      )}
    </div>
  )
}
