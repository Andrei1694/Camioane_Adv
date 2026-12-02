import { fireEvent, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { canvas, defaultFraming, defaultSignal, drawPanel, drawSignal } from '../src/pages/SimulatorPage/truckScreen'
import { installCanvas } from './helpers/canvas'
import { clip, openSimulator } from './helpers/simulator'

it('draws a composed file 1:1, and an ordinary clip as three distinct source and target rectangles', () => {
  const { context } = installCanvas()
  const picture = document.createElement('canvas')
  const target = picture.getContext('2d')!
  const video = document.createElement('video')
  const draw = context(picture).drawImage
  const signal = defaultSignal()
  drawSignal(target, video, canvas, signal, defaultFraming)
  expect(draw.mock.calls).toEqual([[video, 0, 0, 2304, 512]])
  draw.mockClear()
  drawSignal(target, video, { width: 200, height: 100 }, signal, {
    mode: 'copies', fits: { left: 'cover', back: 'contain', right: 'cover' },
  })
  expect(draw.mock.calls).toEqual([
    [video, 0, 0, 200, 100, 0, 0, 1024, 512],
    [video, 0, 0, 200, 100, 1024, 128, 512, 256],
    [video, 25, 0, 150, 100, 1536, 0, 768, 512],
  ])
})

it('blacks out the entire LED panel before drawing only the intersecting and scaled HDMI rectangle', () => {
  const { context } = installCanvas()
  const picture = document.createElement('canvas')
  const panel = document.createElement('canvas')
  const target = panel.getContext('2d')!
  const calls = context(panel)
  const signal = defaultSignal()
  signal.panels.right = { x: -64, y: -32, width: 384, height: 256 }
  drawPanel(target, picture, 'right', signal)
  expect(calls.fillStyle).toBe('#000')
  expect(calls.fillRect.mock.calls).toEqual([[0, 0, 768, 512]])
  expect(calls.drawImage.mock.calls).toEqual([[picture, 0, 0, 320, 224, 128, 64, 640, 448]])
  expect(calls.fillRect.mock.invocationCallOrder[0]).toBeLessThan(calls.drawImage.mock.invocationCallOrder[0])
  signal.panels.right.x = signal.frame.width
  drawPanel(target, picture, 'right', signal)
  expect(calls.fillRect).toHaveBeenCalledTimes(2)
  expect(calls.drawImage).toHaveBeenCalledTimes(1)
})

async function linkedDrawing() {
  const page = await openSimulator({ linked: true })
  await page.assigned(page.first, 3)
  const picture = screen.getByRole<HTMLCanvasElement>('img', { name: /Imaginea HDMI/ })
  return { ...page, picture, hdmi: page.canvas.context(picture) }
}

it('keeps unready and failed frames black and sends the HDMI picture to the corresponding LED canvases', async () => {
  const { media, canvas: recorder, hdmi, picture, first } = await linkedDrawing()
  expect(hdmi.fillStyle).toBe('#000')
  expect(hdmi.fillRect).toHaveBeenLastCalledWith(0, 0, 2304, 512)
  expect(hdmi.drawImage).not.toHaveBeenCalled()
  media.loadMetadata(first, 2304, 512, 30)
  fireEvent.seeked(first)
  expect(hdmi.drawImage).not.toHaveBeenCalled()
  media.loadVideo(first, 2304, 512)
  expect(hdmi.drawImage).toHaveBeenLastCalledWith(first, 0, 0, 2304, 512)
  for (const [label, x, width] of [['stânga', 0, 1024], ['spate', 1024, 512], ['dreapta', 1536, 768]] as const) {
    const panel = screen.getByRole<HTMLCanvasElement>('img', { name: new RegExp(`^Ecranul ${label}`) })
    expect(recorder.context(panel).drawImage).toHaveBeenLastCalledWith(picture, x, 0, width, 512, 0, 0, width, 512)
  }
  hdmi.drawImage.mockClear()
  hdmi.fillRect.mockClear()
  media.failVideo(first)
  fireEvent.seeked(first)
  expect(hdmi.fillRect).toHaveBeenCalledWith(0, 0, 2304, 512)
  expect(hdmi.drawImage).not.toHaveBeenCalled()
})

it('leaves a ready frame black if its slot still holds a clip removed from the list', async () => {
  const files = [clip(3, 'A.mp4'), clip(4, 'B.mp4')]
  const { actor, media, first, second, assigned, add, canvas: recorder } = await openSimulator({ files })
  await add('A.mp4', 'B.mp4')
  await assigned(second, 4)
  const picture = screen.getByRole<HTMLCanvasElement>('img', { name: /Imaginea HDMI/ })
  const hdmi = recorder.context(picture)
  media.loadVideo(first)
  await actor.click(screen.getByRole('button', { name: 'Redă' }))
  media.startPlaying(first)
  await actor.click(screen.getByRole('button', { name: 'Următor' }))
  await actor.click(screen.getByRole('button', { name: /Elimină.*A.mp4/ }))
  hdmi.drawImage.mockClear()
  hdmi.fillRect.mockClear()
  // The pending second slot has yet to take over the visible output.
  expect(first).toHaveAttribute('data-item-id', files[0].id)
  expect(first.readyState).toBe(2)
  fireEvent.seeked(first)
  expect(hdmi.fillRect).toHaveBeenCalledWith(0, 0, 2304, 512)
  expect(hdmi.drawImage).not.toHaveBeenCalled()
})

it('redraws on seek while paused, loops while playing, and cancels both frames and listeners on unmount', async () => {
  const { actor, media, canvas: recorder, hdmi, first, unmount } = await linkedDrawing()
  media.loadVideo(first, 2304, 512)
  expect(recorder.pending.size).toBe(0)
  hdmi.drawImage.mockClear()
  fireEvent.seeked(first)
  expect(hdmi.drawImage).toHaveBeenCalledTimes(1)
  await actor.click(screen.getByRole('button', { name: 'Redă' }))
  media.startPlaying(first)
  expect(recorder.pending.size).toBe(1)
  hdmi.drawImage.mockClear()
  recorder.step()
  expect(hdmi.drawImage).toHaveBeenCalledTimes(1)
  expect(recorder.pending.size).toBe(1)
  await actor.click(screen.getByRole('button', { name: 'Pauză' }))
  expect(recorder.pending.size).toBe(0)
  await actor.click(screen.getByRole('button', { name: 'Redă' }))
  expect(recorder.pending.size).toBe(1)
  unmount()
  expect(recorder.pending.size).toBe(0)
  hdmi.fillRect.mockClear()
  for (const event of ['seeked', 'loadeddata', 'emptied']) fireEvent(first, new Event(event))
  recorder.step()
  expect(hdmi.fillRect).not.toHaveBeenCalled()
})
