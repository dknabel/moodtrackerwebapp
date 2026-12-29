import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SleepControl } from './SleepControl'
import { sleepSummary } from '../../lib/sleep'

const defaults = {
  bedtime: '',
  wake_time: '',
  sleep_hours: null as number | null,
  sleep_quality: null as number | null,
  tonight_bedtime: '',
}

describe('SleepControl', () => {
  it('auto-calculates sleep hours from bedtime prop and typed wake time', async () => {
    const onChange = vi.fn()
    render(<SleepControl values={{ ...defaults, bedtime: '22:00' }} onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Woke up'), '06:00')
    await waitFor(() => {
      const last = onChange.mock.calls[onChange.mock.calls.length - 1][0]
      expect(last.sleep_hours).toBe(8)
    })
  })

  it('propagates tonight_bedtime through onChange without affecting sleep_hours', async () => {
    const onChange = vi.fn()
    render(<SleepControl values={defaults} onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Going to bed tonight'), '23:00')
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(last.tonight_bedtime).toBe('23:00')
    expect(last.sleep_hours).toBeNull()
  })

  it('starts sleep quality unanswered and can clear it', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<SleepControl values={defaults} onChange={onChange} />)
    expect(screen.queryByRole('button', { name: 'Clear sleep quality' })).not.toBeInTheDocument()
    rerender(<SleepControl values={{ ...defaults, sleep_quality: 4 }} onChange={onChange} />)
    expect(screen.getByRole('button', { name: '4' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Clear sleep quality' }))
    expect(onChange).toHaveBeenCalledWith({ ...defaults, sleep_quality: null })
  })

  it.each([
    [{}, ''],
    [{ sleep_hours: 7.9 }, '7.9 hours'],
    [{ sleep_hours: 1, sleep_quality: 4 }, '1 hour, quality 4 of 5'],
    [{ sleep_quality: 2 }, 'Quality 2 of 5'],
    [{ tonight_bedtime: '23:00' }, 'Bed at 11:00 PM'],
  ])('sums up %o', (over, expected) => {
    expect(sleepSummary({ ...defaults, ...over })).toBe(expected)
  })
})
