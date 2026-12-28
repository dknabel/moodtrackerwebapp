import { focusRing } from '../../lib/styles'

/** Takes an answer back to "not set". */
export function ClearButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Clear ${label}`}
      onClick={onClick}
      className={`self-start py-1 text-sm text-muted underline rounded ${focusRing}`}
    >
      Clear
    </button>
  )
}
