import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sheet } from './Sheet'

describe('Sheet', () => {
  it('is a labelled dialog that closes by button and by Escape', async () => {
    const onClose = vi.fn()
    render(<Sheet title="Edit medications" onClose={onClose}>content</Sheet>)
    expect(screen.getByRole('dialog', { name: 'Edit medications' })).toHaveTextContent('content')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('closes from the backdrop, but not when a drag that began inside ends there', () => {
    const onClose = vi.fn()
    render(<Sheet title="Edit" onClose={onClose}><input aria-label="Name" /></Sheet>)
    const backdrop = screen.getByRole('dialog').parentElement!.parentElement!
    fireEvent.pointerDown(screen.getByLabelText('Name'))
    fireEvent.click(backdrop)
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.pointerDown(backdrop)
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  describe('with the on-screen keyboard', () => {
    afterEach(() => vi.unstubAllGlobals())

    const fakeViewport = () => {
      const view = Object.assign(new EventTarget(), { offsetTop: 0, height: 800, scale: 1 })
      vi.stubGlobal('visualViewport', view)
      return view
    }
    const area = () => screen.getByRole('dialog').parentElement!

    it('stays inside the part of the screen the keyboard leaves visible', () => {
      const view = fakeViewport()
      render(<Sheet title="Edit" onClose={() => {}}><input aria-label="Dose" /></Sheet>)
      const input = screen.getByLabelText('Dose')
      input.focus()
      const scroll = vi.spyOn(input, 'scrollIntoView')

      Object.assign(view, { offsetTop: 300, height: 460 })
      act(() => void view.dispatchEvent(new Event('resize')))
      expect(area()).toHaveStyle({ top: '300px', height: '460px' })
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest' })

      Object.assign(view, { offsetTop: 0, height: 800 })
      act(() => void view.dispatchEvent(new Event('scroll')))
      expect(area()).toHaveStyle({ top: '0px', height: '800px' })
    })

    it('leaves the sheet alone when the page is pinch-zoomed', () => {
      const view = fakeViewport()
      render(<Sheet title="Edit" onClose={() => {}}>content</Sheet>)
      Object.assign(view, { offsetTop: 100, height: 400, scale: 2 })
      act(() => void view.dispatchEvent(new Event('resize')))
      expect(area().style.height).toBe('')
      expect(area().style.top).toBe('')
    })
  })
})
