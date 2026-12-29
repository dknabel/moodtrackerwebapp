import { createPortal } from 'react-dom'
import { useModal } from '../../hooks/useModal'
import { btnSecondary, sectionTitle } from '../../lib/styles'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useModal(onCancel)
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-5"
      // Portals bubble through React, so keep clicks from closing a sheet underneath.
      onClick={e => { e.stopPropagation(); onCancel() }}
    >
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-sm rounded-xl bg-ground p-6 text-ink"
      >
        <h2 id="confirm-dialog-title" className={sectionTitle}>{title}</h2>
        <p id="confirm-dialog-message" className="mt-2 text-muted">{message}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 rounded-md bg-danger px-5 font-semibold text-ground"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
