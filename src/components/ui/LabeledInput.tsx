import { useId, type InputHTMLAttributes } from 'react'
import { input } from '../../lib/styles'

interface LabeledInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string
  onChange: (value: string) => void
}

export function LabeledInput({ label, onChange, className = '', ...props }: LabeledInputProps) {
  const id = useId()
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] text-muted">{label}</label>
      <input id={id} onChange={e => onChange(e.target.value)} className={input} {...props} />
    </div>
  )
}
