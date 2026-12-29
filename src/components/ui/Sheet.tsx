import { useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useModal } from '../../hooks/useModal'
import { useVisibleArea } from '../../hooks/useVisibleArea'
import { sectionTitle } from '../../lib/styles'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Slides up from the bottom on phones; a centred dialog on wider screens. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const ref = useModal(onClose)
  const areaRef = useVisibleArea()
  // Selecting text and letting go outside the sheet also ends in a click on the backdrop.
  const pressedOutside = useRef(false)
  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/55"
      onPointerDown={e => { pressedOutside.current = !ref.current?.contains(e.target as Node) }}
      onClick={() => { if (pressedOutside.current) onClose() }}
    >
      <div ref={areaRef} className="absolute inset-x-0 top-0 flex h-full items-end desk:items-center desk:justify-center desk:p-6">
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={e => e.stopPropagation()}
          className="max-h-[min(88dvh,calc(100%_-_env(safe-area-inset-top)_-_0.5rem))] scroll-pb-6 scroll-pt-24 w-full overflow-y-auto rounded-t-xl bg-ground px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-ink desk:max-w-[560px] desk:rounded-xl desk:px-7"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between bg-ground pb-2 pt-4">
            <h2 className={sectionTitle}>{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-3 grid size-11 place-items-center">
              <X className="size-6" strokeWidth={1.75} />
            </button>
          </div>
          {children}
        </div>
        {/* Carries the sheet down behind the keyboard, whose see-through toolbar would show the page. */}
        <div aria-hidden="true" onClick={e => e.stopPropagation()} className="absolute inset-x-0 top-full h-[50dvh] bg-ground desk:hidden" />
      </div>
    </div>,
    document.body,
  )
}
