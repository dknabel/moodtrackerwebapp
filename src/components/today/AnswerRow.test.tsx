import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { AnswerRow } from './AnswerRow'

function Row({ startOpen = false }: { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <AnswerRow label="Sleep" summary="" open={open} onToggle={() => setOpen(o => !o)}>
      <p>Controls</p>
    </AnswerRow>
  )
}

afterEach(() => vi.restoreAllMocks())

it('brings its controls into view when opened, and leaves the page alone when closed', async () => {
  const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
  render(<Row />)
  expect(scroll).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: /sleep/i }))
  expect(screen.getByText('Controls')).toBeInTheDocument()
  expect(scroll).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' })

  await userEvent.click(screen.getByRole('button', { name: /sleep/i }))
  expect(scroll).toHaveBeenCalledTimes(1)
})
