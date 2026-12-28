import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ScaleInput } from './ScaleInput'

describe('ScaleInput', () => {
  it('offers one numbered button per value on a short scale', async () => {
    const onChange = vi.fn()
    render(<ScaleInput label="Energy" value={3} min={1} max={10} lowLabel="Drained" highLabel="Wired" onChange={onChange} />)
    expect(screen.getAllByRole('button')).toHaveLength(10)
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Drained')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '8' }))
    expect(onChange).toHaveBeenCalledWith(8)
  })
  it('uses a slider above 11 values and shows the exact number', () => {
    render(<ScaleInput label="Focus" value={42} min={0} max={100} onChange={() => {}} />)
    expect(screen.getByRole('slider', { name: 'Focus' })).toHaveValue('42')
    expect(screen.getByText('42')).toBeInTheDocument()
  })
  it('records the middle when an unset slider is tapped without moving', () => {
    const onChange = vi.fn()
    render(<ScaleInput label="Focus" value={null} min={0} max={100} onChange={onChange} />)
    fireEvent.click(screen.getByRole('slider'))
    expect(onChange).toHaveBeenCalledWith(50)
  })
})
