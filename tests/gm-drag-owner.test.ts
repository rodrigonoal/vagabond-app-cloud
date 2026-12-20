// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { gesture } from '../apps/web/src/sheet/gm-drag-owner'
import { localRecord } from '../apps/web/src/storage/local-record'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

function drag() {
  let draw: FrameRequestCallback | undefined
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((fn) => {
      draw = fn
      return 42
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const handle = document.createElement('button')
  handle.hasPointerCapture = () => true
  handle.releasePointerCapture = vi.fn()
  const render = vi.fn(),
    cleanup = vi.fn()
  const owner = gesture(9, handle, render, cleanup)
  return { owner, render, cleanup, handle, frame: () => draw?.(0) }
}

it('coalesces free movement, ignores unrelated pointers and closes only once', () => {
  const { owner, render, cleanup, handle, frame } = drag()
  for (let i = 0; i < 20; i++) owner.sample({ clientX: i, clientY: 2, timeStamp: i })
  expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
  expect(owner.finish(8)).toBe(false)
  frame()
  expect(render).toHaveBeenCalledExactlyOnceWith({ clientX: 19, clientY: 2, timeStamp: 19 })
  expect(owner.finish(9)).toBe(true)
  expect(owner.cancel()).toBe(false)
  expect(cleanup).toHaveBeenCalledTimes(1)
  expect(handle.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(9)
})

it.each(['blur', 'pagehide', 'resize', 'wheel', 'Escape'])('interrupts on %s before the first frame', (reason) => {
  const { owner, render, cleanup, frame } = drag()
  owner.sample({ clientX: 2, clientY: 1, timeStamp: 0 })
  window.dispatchEvent(reason === 'Escape' ? new KeyboardEvent('keydown', { key: reason }) : new Event(reason))
  frame()
  expect(owner.finish(9)).toBe(false)
  expect(render).not.toHaveBeenCalled()
  expect(cleanup).toHaveBeenCalledTimes(1)
})

it('rotates confirmed local revisions without overwriting a concurrent editor', () => {
  const first = localRecord('gm'),
    other = localRecord('gm')
  first.read()
  first.write('a', 'previous')
  other.read()
  first.write('b', 'previous')
  expect(() => other.write('late', 'previous')).toThrow()
  expect(localStorage.getItem('gm')).toBe('b')
  expect(localStorage.getItem('previous')).toBe('a')
})

it('rejects a release after the viewport changed but before the resize event arrived', () => {
  const { owner, cleanup, handle, render, frame } = drag()
  owner.sample({ clientX: 2, clientY: 1, timeStamp: 0 })
  vi.stubGlobal('innerWidth', window.innerWidth - 40)
  expect(owner.finish(9)).toBe(false)
  frame()
  expect(render).not.toHaveBeenCalled()
  expect(cleanup).toHaveBeenCalledTimes(1)
  expect(handle.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(9)
  window.dispatchEvent(new Event('resize'))
  expect(cleanup).toHaveBeenCalledTimes(1)
})
