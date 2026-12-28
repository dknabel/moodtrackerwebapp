/** Stays in view above the tabs, because the header may be scrolled away. */
export function SaveNotice({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[640px] items-center justify-between gap-4 bg-danger px-5 py-2 text-ground desk:bottom-0"
    >
      <p className="min-w-0 break-words">Your last change isn't saved. {error}</p>
      <button type="button" onClick={onRetry} className="min-h-11 shrink-0 font-semibold underline underline-offset-4">
        Try again
      </button>
    </div>
  )
}
