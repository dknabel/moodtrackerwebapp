import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useModal } from '../../hooks/useModal'
import { sectionTitle } from '../../lib/styles'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Slides up from the bottom on phones; a centred dialog on wider screens. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const ref = useModal(onClose)
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end bg-black/55 desk:items-center desk:justify-center desk:p-6" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
        className="max-h-[88dvh] w-full overflow-y-auto rounded-t-xl bg-ground px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-ink desk:max-w-[560px] desk:rounded-xl desk:px-7"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-ground pb-2 pt-4">
          <h2 className={sectionTitle}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-3 grid size-11 place-items-center">
            <X className="size-6" strokeWidth={1.75} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
