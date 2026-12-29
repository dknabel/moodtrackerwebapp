interface SwitchProps {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

export function Switch({ label, checked, disabled, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group grid h-11 w-[52px] shrink-0 place-items-center disabled:opacity-45"
    >
      <span className="relative h-7 w-12 rounded-full border-2 border-muted transition-colors group-aria-checked:border-ink group-aria-checked:bg-ink">
        <span className="absolute left-[3px] top-[3px] size-[18px] rounded-full bg-muted transition-transform group-aria-checked:translate-x-5 group-aria-checked:bg-ground" />
      </span>
    </button>
  )
}
