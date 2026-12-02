import { act, fireEvent, renderHook, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { deferred } from './helpers/fixtures'
import { installMedia } from './helpers/media'
import { clip, openSimulator } from './helpers/simulator'
import { useDisplayPlayback } from '../src/lib/useDisplayPlayback'

const list = [clip(3, 'A.mp4'), clip(4, 'B.mp4'), clip(5, 'C.mp4')]
function button(name: string | RegExp) { return screen.getByRole('button', { name }) }
function framing() { return within(screen.getByRole('region', { name: 'Încadrare' })) }

async function twoClips() {
  const page = await openSimulator({ files: list })
  await page.add('A.mp4', 'B.mp4')
  await page.assigned(page.second, 4)
  page.media.loadVideo(page.first)
  return page
}

it('hides the old dimensions while the selected clip has no metadata', async () => {
  const { actor, media, second } = await twoClips()
  expect(framing().getByText('1920 × 1080 px')).toBeVisible()
  await actor.click(button('Următor'))
  expect(screen.queryByRole('region', { name: 'Încadrare' })).toBeNull()
  media.failVideo(second)
  expect(screen.getByRole('alert')).toHaveTextContent('B.mp4')
  expect(screen.queryByRole('region', { name: 'Încadrare' })).toBeNull()
})

it('reports a failed preload when selected while paused and retries that clip', async () => {
  const { actor, media, first, second } = await twoClips()
  await actor.click(button('Redă'))
  media.startPlaying(first)
  await actor.click(button('Pauză'))
  media.failVideo(second)
  expect(screen.queryByRole('alert')).toBeNull()
  await actor.click(button('Următor'))
  expect(screen.getByRole('alert')).toHaveTextContent('„B.mp4” nu poate fi redat')
  await actor.click(button('Redă'))
  expect(second.error).toBeNull()
  media.loadVideo(second, 640, 480)
  media.startPlaying(second)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(framing().getByText('640 × 480 px')).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent('În buclă')
})

it('plays a single muted clip in a loop and pauses on request', async () => {
  const { actor, assigned, media, first } = await openSimulator({ linked: true })
  await assigned(first, 3)
  media.loadVideo(first)
  expect(first.loop).toBe(true)
  expect(first.muted).toBe(true)
  expect(screen.queryByRole('button', { name: 'Următor' })).toBeNull()
  await actor.click(button('Redă'))
  media.startPlaying(first)
  expect(screen.getByRole('status')).toHaveTextContent('În buclă')
  media.endVideo(first)
  expect(button('Pauză')).toBeEnabled()
  await actor.click(button('Pauză'))
  expect(first.paused).toBe(true)
  expect(screen.getByRole('status')).toHaveTextContent('Pauză')
})

it('advances to the preloaded clip, refills the old slot, and wraps backward from the beginning', async () => {
  const { add, actor, first, second, assigned, media } = await openSimulator({ files: list })
  await add(...list.map((item) => item.originalName))
  await assigned(first, 3)
  await assigned(second, 4)
  expect(first.loop).toBe(false)
  media.loadVideo(first)
  media.loadVideo(second, 640, 480)
  await actor.click(button('Redă'))
  media.startPlaying(first)
  media.endVideo(first)
  expect(framing().getByText('B.mp4')).toBeVisible()
  expect(framing().getByText('640 × 480 px')).toBeVisible()
  media.startPlaying(second)
  await assigned(first, 5)
  await actor.click(button('Anterior'))
  media.loadVideo(first)
  media.startPlaying(first)
  expect(framing().getByText('A.mp4')).toBeVisible()
  await actor.click(button('Anterior'))
  await assigned(second, 5)
  media.loadVideo(second, 320, 240)
  media.startPlaying(second)
  expect(framing().getByText('C.mp4')).toBeVisible()
})

it('retains the playing clip by ID on reorder and add, then selects the neighbour on removal', async () => {
  const { actor, media, first, second, add, assigned } = await twoClips()
  await actor.click(button('Redă'))
  media.startPlaying(first)
  first.currentTime = 6
  fireEvent.timeUpdate(first)
  await actor.click(button(/^↑ Sus\s*B\.mp4$/))
  await assigned(first, 3)
  expect(first.paused).toBe(false)
  expect(screen.getByRole('slider')).toHaveValue('6')
  expect(framing().getByText('A.mp4')).toBeVisible()
  await add('C.mp4')
  await assigned(second, 5)
  expect(first.paused).toBe(false)
  expect(screen.getByRole('slider')).toHaveValue('6')
  expect(framing().getByText('A.mp4')).toBeVisible()
  await actor.click(button(/^Elimină.*A[.]mp4$/))
  await assigned(first, 5)
  expect(first.paused).toBe(false)
  media.loadVideo(first)
  media.startPlaying(first)
  expect(framing().getByText('C.mp4')).toBeVisible()
})

it('reports a rejected play, ignores a late rejection after skip and ignores inactive-slot events', async () => {
  const { actor, media, first, second } = await twoClips()
  media.play.mockRejectedValueOnce(new Error('blocked'))
  await actor.click(button('Redă'))
  expect(await screen.findByRole('alert')).toHaveTextContent('A.mp4')
  const pending = deferred<void>()
  media.play.mockReturnValueOnce(pending.promise)
  await actor.click(button('Redă'))
  await actor.click(button('Următor'))
  media.loadVideo(second)
  media.startPlaying(second)
  await act(async () => pending.reject(new Error('old request')))
  media.failVideo(first)
  fireEvent.ended(first)
  fireEvent.waiting(first)
  media.startPlaying(first)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('status')).toHaveTextContent('În buclă')
  expect(framing().getByText('B.mp4')).toBeVisible()
  fireEvent.waiting(second)
  expect(screen.getByRole('status')).toHaveTextContent('Se încarcă')
  fireEvent.pause(second)
  expect(button('Pauză')).toBeEnabled()
})

it('keeps the scrubber and timecode in sync with playback, seeking and slot changes', async () => {
  const { actor, first, second, media } = await twoClips()
  const slider = screen.getByRole('slider', { name: 'Poziția de redare' })
  expect(slider).toBeEnabled()
  first.currentTime = 7.2
  fireEvent.timeUpdate(first)
  expect(slider).toHaveAttribute('aria-valuetext', '0:07.2 din 0:30.0')
  fireEvent.change(slider, { target: { value: '12.4' } })
  expect(first.currentTime).toBe(12.4)
  media.loadVideo(second, 800, 600, 80)
  await actor.click(button('Următor'))
  expect(slider).toHaveAttribute('aria-valuetext', '0:00.0 din 1:20.0')
  fireEvent.timeUpdate(first)
  expect(slider).toHaveValue('0')
})

it('restores per-clip modes and fits, marks suggested fits and can return to them', async () => {
  const { actor, second, media } = await twoClips()
  const back = framing().getByLabelText('Spate')
  expect(back).toHaveValue('contain')
  expect(within(back).getByRole('option', { selected: true })).toHaveTextContent('sugerat')
  await actor.selectOptions(back, 'cover')
  expect(back).toHaveAccessibleDescription(/Se taie/)
  media.loadVideo(second, 2304, 512)
  await actor.click(button('Următor'))
  expect(framing().queryByLabelText('Spate')).toBeNull()
  await actor.selectOptions(framing().getByLabelText('Cum ajunge pe ecrane'), 'copies')
  expect(framing().getByText(/Fișierul are deja trei copii/)).toBeVisible()
  await actor.click(button('Anterior'))
  expect(framing().getByLabelText('Cum ajunge pe ecrane')).toHaveValue('auto')
  expect(framing().getByLabelText('Spate')).toHaveValue('cover')
  await actor.click(button('Folosește sugestiile'))
  expect(framing().getByLabelText('Spate')).toHaveValue('contain')
  await actor.click(button('Următor'))
  expect(framing().getByLabelText('Cum ajunge pe ecrane')).toHaveValue('copies')
})

it('revokes every object URL after the list changes or the page closes', async () => {
  const { actor, assigned, first, unmount } = await twoClips()
  await actor.click(button(/^Elimină.*A[.]mp4$/))
  await assigned(first, 4)
  unmount()
  const created = vi.mocked(URL.createObjectURL).mock.results.map(({ value }) => value)
  expect(created.length).toBeGreaterThanOrEqual(3)
  expect(vi.mocked(URL.revokeObjectURL).mock.calls.flat().sort()).toEqual(created.sort())
})

it('opens a prepared display list paused and reloads a replacement file with the same ID', () => {
  const media = installMedia()
  const initialProps: { output: { window: Window } | null } = { output: null }
  const display = renderHook(({ output }) => useDisplayPlayback(output), { initialProps })
  const first = document.createElement('video')
  display.result.current.first.current = first
  display.result.current.second.current = document.createElement('video')
  const item = { id: 'local-test', name: 'Local.mp4', blob: new Blob(['first']) }
  act(() => display.result.current.prepare([item]))
  expect(URL.createObjectURL).not.toHaveBeenCalled()
  display.rerender({ output: { window } })
  expect(first.paused).toBe(true)
  media.loadVideo(first)
  act(() => display.result.current.play())
  media.startPlaying(first)
  first.currentTime = 11
  const oldUrl = first.src
  const replacement = { ...item, blob: new Blob(['replacement']) }
  act(() => display.result.current.prepare([replacement]))
  expect(first.paused).toBe(true)
  expect(first.currentTime).toBe(0)
  expect(first.src).not.toBe(oldUrl)
  expect(URL.createObjectURL).toHaveBeenLastCalledWith(replacement.blob)
  expect(URL.revokeObjectURL).toHaveBeenCalledWith(oldUrl)
  const newUrl = first.src
  display.rerender({ output: null })
  expect(first).not.toHaveAttribute('src')
  expect(URL.revokeObjectURL).toHaveBeenCalledWith(newUrl)
})
