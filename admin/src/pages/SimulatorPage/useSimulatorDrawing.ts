import { useEffect } from 'react'
import type { RefObject } from 'react'
import type { useDisplayPlayback } from '../../lib/useDisplayPlayback'
import { defaultFraming, drawPanel, drawSignal, panelIds } from './truckScreen'
import type { ClipFraming, PanelId, TruckSignal } from './truckScreen'

export type PanelCanvases = Record<PanelId, HTMLCanvasElement | null>

/** Follows the truck's own path: clip, then the HDMI picture, then each panel's LEDs. The picture's canvas is the HDMI frame's size. */
export function useSimulatorDrawing(playback: ReturnType<typeof useDisplayPlayback>, signal: TruckSignal,
  framings: Record<string, ClipFraming>, canvases: RefObject<PanelCanvases>, picture: RefObject<HTMLCanvasElement | null>) {
  const { first, second, visibleSlot, phase, active, items } = playback

  useEffect(() => {
    const videos = [first.current, second.current]
    const video = videos[visibleSlot]
    const hdmi = picture.current
    const context = hdmi?.getContext('2d', { alpha: false })
    if (!hdmi || !context || !video) return
    context.imageSmoothingQuality = 'high'
    let frame = 0

    function draw() {
      if (!hdmi || !context || !video) return
      context.fillStyle = '#000'
      context.fillRect(0, 0, hdmi.width, hdmi.height)
      const source = { width: video.videoWidth, height: video.videoHeight }
      // Until a new clip is ready its slot still belongs to an earlier one.
      const id = video.dataset.itemId ?? ''
      const listed = items.some((item) => item.id === id)
      if (listed && phase !== 'error' && video.readyState >= 2 && source.width && source.height) {
        drawSignal(context, video, source, signal, framings[id] ?? defaultFraming)
      }
      for (const panel of panelIds) {
        const target = canvases.current[panel]?.getContext('2d', { alpha: false })
        if (!target) continue
        target.imageSmoothingQuality = 'high'
        drawPanel(target, hdmi, panel, signal)
      }
    }
    function loop() {
      draw()
      frame = requestAnimationFrame(loop)
    }
    if (active) loop()
    else draw()
    video.addEventListener('loadeddata', draw)
    video.addEventListener('seeked', draw)
    video.addEventListener('emptied', draw)
    return () => {
      cancelAnimationFrame(frame)
      video.removeEventListener('loadeddata', draw)
      video.removeEventListener('seeked', draw)
      video.removeEventListener('emptied', draw)
    }
  }, [first, second, visibleSlot, phase, active, items, signal, framings, canvases, picture])
}
