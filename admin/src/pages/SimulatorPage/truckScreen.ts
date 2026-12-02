// The truck's panels and the phone playlist's framing. Mirrors
// mobile/src/features/truck-screen/profile.ts, so a clip looks here as the phone prepares it.
// Sizes: hardware_docs/Phone-HDMI-Playback.md.
import { placement } from '../../lib/framing'
import type { Rect, Size } from '../../lib/framing'
import type { Fit } from '../../lib/screenPreset'

export const panelIds = ['left', 'back', 'right'] as const
export type PanelId = typeof panelIds[number]
export type PanelRects = Record<PanelId, Rect>
export type PanelFits = Record<PanelId, Fit>

/** Where each whole LED panel reads the HDMI frame, in HDMI pixels. */
export interface TruckSignal {
  frame: Size
  panels: PanelRects
}

export interface TruckPanel {
  label: string
  /** The part of the truck, for people who don't know the panel names. */
  place: string
  /** Measured by the owner on 2026-11-19. */
  cm: Size
  /** Inferred from the measured size at 2.56 px/cm (P3.91); not confirmed on the truck. */
  leds: Size
  /** What is past the panel's left and right edges for someone facing it. */
  edges: readonly [string, string]
}

export const truckPanels: Record<PanelId, TruckPanel> = {
  left: { label: 'Stânga', place: 'latura din partea șoferului', cm: { width: 400, height: 200 }, leds: { width: 1024, height: 512 }, edges: ['cabină', 'colț spate'] },
  back: { label: 'Spate', place: 'spatele camionului', cm: { width: 200, height: 200 }, leds: { width: 512, height: 512 }, edges: ['colț stânga', 'colț dreapta'] },
  right: { label: 'Dreapta', place: 'latura din partea pasagerului', cm: { width: 300, height: 200 }, leds: { width: 768, height: 512 }, edges: ['colț spate', 'cabină'] },
}

/** Building blocks in LEDs. The owner reported the cabinet; the photos support its 50 × 100 cm. */
export const cabinet: Size = { width: 128, height: 256 }
export const ledModule: Size = { width: 64, height: 64 }

/** The combined picture: all three panels, edge to edge. */
export const canvas: Size = { width: 2304, height: 512 }
/** "Version B": contiguous panels at 2.56 px/cm. The photos support it; only the truck confirms it. */
const nativePanels: PanelRects = {
  left: { x: 0, y: 0, width: 1024, height: 512 },
  back: { x: 1024, y: 0, width: 512, height: 512 },
  right: { x: 1536, y: 0, width: 768, height: 512 },
}

/** Filling a panel is worth it only while the clip loses at most this share of one side. */
const maxCrop = 0.25
/** The phone prepares a clip only for a panel with at least this much of its own HDMI pixels. */
const minVisible = 64
/** H.264 sizes the phone's converter accepts. */
const outputLimits = { min: 64, max: 4096 }

export const rectLimits = { position: 4096, minSize: 64, maxSize: 4096 }
export const frameLimits = { min: 64, max: 8192 }

function mapPanels(transform: (rect: Rect) => Rect): PanelRects {
  return { left: transform(nativePanels.left), back: transform(nativePanels.back), right: transform(nativePanels.right) }
}

/** One HDMI pixel on one LED, from the top-left corner. */
export function exactPanels() {
  return mapPanels((rect) => ({ ...rect }))
}

/** For a controller that scales its whole HDMI input onto the LED canvas. */
export function stretchedPanels(frame: Size) {
  function scaleX(value: number) { return Math.round(value * frame.width / canvas.width) }
  function scaleY(value: number) { return Math.round(value * frame.height / canvas.height) }
  // Scale edges rather than sizes so neighbours keep touching.
  return mapPanels((rect) => ({
    x: scaleX(rect.x), y: scaleY(rect.y),
    width: scaleX(rect.x + rect.width) - scaleX(rect.x), height: scaleY(rect.y + rect.height) - scaleY(rect.y),
  }))
}

export function defaultSignal(): TruckSignal {
  return { frame: { ...canvas }, panels: exactPanels() }
}

export function validRect({ x, y, width, height }: Rect) {
  return [x, y, width, height].every(Number.isInteger)
    && Math.abs(x) <= rectLimits.position && Math.abs(y) <= rectLimits.position
    && [width, height].every((side) => side >= rectLimits.minSize && side <= rectLimits.maxSize)
}

export function validPanels(panels: PanelRects) {
  return panelIds.every((id) => validRect(panels[id]))
}

export function validFrame({ width, height }: Size) {
  return [width, height].every((side) => Number.isInteger(side) && side >= frameLimits.min && side <= frameLimits.max)
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
}

function decodeSize(value: unknown): Size | null {
  const { width, height } = record(value)
  return typeof width === 'number' && typeof height === 'number' ? { width, height } : null
}

function decodeRect(value: unknown): Rect | null {
  const { x, y } = record(value)
  const size = decodeSize(value)
  if (!size || typeof x !== 'number' || typeof y !== 'number') return null
  const rect = { x, y, ...size }
  return validRect(rect) ? rect : null
}

export function decodeSignal(value: unknown): TruckSignal | null {
  const { frame: storedFrame, panels } = record(value)
  const frame = decodeSize(storedFrame)
  const rects = record(panels)
  const left = decodeRect(rects.left)
  const back = decodeRect(rects.back)
  const right = decodeRect(rects.right)
  return frame && validFrame(frame) && left && back && right ? { frame, panels: { left, back, right } } : null
}

export function sameSize(a: Size, b: Size) {
  return a.width === b.width && a.height === b.height
}

export function formatSize({ width, height }: Size) {
  return `${width} × ${height}`
}

/** The part of a panel the HDMI frame reaches. LEDs outside it stay dark. */
export function litRect(rect: Rect, frame: Size): Rect | null {
  const x = Math.max(0, rect.x)
  const y = Math.max(0, rect.y)
  const width = Math.min(frame.width, rect.x + rect.width) - x
  const height = Math.min(frame.height, rect.y + rect.height) - y
  return width > 0 && height > 0 ? { x, y, width, height } : null
}

/** The lit part, when the phone considers it big enough to prepare a clip for. */
function visibleRect(rect: Rect, frame: Size): Rect | null {
  const lit = litRect(rect, frame)
  return lit && lit.width >= minVisible && lit.height >= minVisible ? lit : null
}

export interface PanelLoss { pixels: Size, cm: Size }

/** How much of a panel gets no signal, or null when all of it does. */
export function panelLoss(id: PanelId, { frame, panels }: TruckSignal): PanelLoss | null {
  const rect = panels[id]
  const lit = litRect(rect, frame)
  const pixels = { width: rect.width - (lit?.width ?? 0), height: rect.height - (lit?.height ?? 0) }
  if (!pixels.width && !pixels.height) return null
  const { cm } = truckPanels[id]
  return { pixels, cm: {
    width: Math.round(pixels.width * cm.width / rect.width), height: Math.round(pixels.height * cm.height / rect.height),
  } }
}

function even(value: number) { return value + value % 2 }

/** Prepared clips start at the frame's top-left corner and end at the last panel. H.264 needs even sides. */
function outputSize({ frame, panels }: TruckSignal): Size {
  const visible = panelIds.flatMap((id) => visibleRect(panels[id], frame) ?? [])
  return {
    width: even(Math.max(outputLimits.min, ...visible.map((rect) => rect.x + rect.width))),
    height: even(Math.max(outputLimits.min, ...visible.map((rect) => rect.y + rect.height))),
  }
}

/** Why the phone can't prepare three copies for this signal, or an empty string. */
export function copiesProblem(signal: TruckSignal) {
  const missing = panelIds.filter((id) => !visibleRect(signal.panels[id], signal.frame)).map((id) => truckPanels[id].label)
  if (missing.length) return `${missing.join(', ')}: imaginea de ${formatSize(signal.frame)} px nu ajunge până la acest ecran. Telefonul nu poate pregăti cele trei copii.`
  const size = outputSize(signal)
  return size.width > outputLimits.max || size.height > outputLimits.max
    ? `Zona ecranelor depășește ${outputLimits.max} px. Telefonul nu poate pregăti cele trei copii.` : ''
}

/** The visible part of a panel in centimetres, so proportions are the physical ones. */
function visibleCm(rect: Rect, visible: Rect, cm: Size): Size {
  return { width: visible.width * cm.width / rect.width, height: visible.height * cm.height / rect.height }
}

/** Fills panels close to the clip's shape and keeps the whole clip on the others, like the square back. */
export function suggestFits({ frame, panels }: TruckSignal, source: Size): PanelFits {
  function fit(id: PanelId): Fit {
    const visible = visibleRect(panels[id], frame)
    if (!visible) return 'contain'
    const area = visibleCm(panels[id], visible, truckPanels[id].cm)
    const ratio = (source.width / source.height) / (area.width / area.height)
    return 1 - Math.min(ratio, 1 / ratio) <= maxCrop ? 'cover' : 'contain'
  }
  return { left: fit('left'), back: fit('back'), right: fit('right') }
}

/** Where the three copies of one clip land in the HDMI frame, each fitted to its panel's physical shape. */
export function composeCopies(signal: TruckSignal, source: Size, fits: PanelFits): ReturnType<typeof placement>[] {
  if (copiesProblem(signal)) return []
  return panelIds.map((id) => {
    const rect = signal.panels[id]
    const visible = visibleRect(rect, signal.frame)!
    const { cm } = truckPanels[id]
    const cmPerPixel = { x: cm.width / rect.width, y: cm.height / rect.height }
    const fitted = placement(source.width, source.height, { x: 0, y: 0, ...visibleCm(rect, visible, cm) }, fits[id])
    return {
      ...fitted,
      dx: visible.x + fitted.dx / cmPerPixel.x, dy: visible.y + fitted.dy / cmPerPixel.y,
      dw: fitted.dw / cmPerPixel.x, dh: fitted.dh / cmPerPixel.y,
    }
  })
}

export interface FitOutcome {
  /** Share of the clip cut off, on each axis. */
  cut: Size
  /** Black left around the clip, in centimetres on the truck. */
  bars: Size
}

/** What a fit costs on one screen, or null when the phone can't prepare a clip for it. */
export function fitOutcome(id: PanelId, { frame, panels }: TruckSignal, source: Size, fit: Fit): FitOutcome | null {
  const visible = visibleRect(panels[id], frame)
  if (!visible) return null
  const area = visibleCm(panels[id], visible, truckPanels[id].cm)
  const { sw, sh, dw, dh } = placement(source.width, source.height, { x: 0, y: 0, ...area }, fit)
  return {
    cut: { width: 1 - sw / source.width, height: 1 - sh / source.height },
    bars: { width: area.width - dw, height: area.height - dh },
  }
}

export type ClipMode = 'auto' | 'copies' | 'direct'
export interface ClipFraming { mode: ClipMode, fits: PanelFits | null }

export const defaultFraming: ClipFraming = { mode: 'auto', fits: null }

/** A file already composed for the truck plays as it is; any other clip becomes three copies. */
export function resolveMode(mode: ClipMode, source: Size): 'copies' | 'direct' {
  return mode === 'auto' ? sameSize(source, canvas) ? 'direct' : 'copies' : mode
}

/** Draws one video frame into the HDMI picture, at native HDMI pixels. */
export function drawSignal(context: CanvasRenderingContext2D, video: CanvasImageSource, source: Size, signal: TruckSignal, framing: ClipFraming) {
  if (resolveMode(framing.mode, source) === 'direct') {
    context.drawImage(video, 0, 0, source.width, source.height)
    return
  }
  for (const { sx, sy, sw, sh, dx, dy, dw, dh } of composeCopies(signal, source, framing.fits ?? suggestFits(signal, source))) {
    context.drawImage(video, sx, sy, sw, sh, dx, dy, dw, dh)
  }
}

/** Copies a panel's part of the HDMI picture onto its LEDs, one canvas pixel per LED. */
export function drawPanel(context: CanvasRenderingContext2D, picture: CanvasImageSource, id: PanelId, { frame, panels }: TruckSignal) {
  const { leds } = truckPanels[id]
  context.fillStyle = '#000'
  context.fillRect(0, 0, leds.width, leds.height)
  const rect = panels[id]
  const lit = litRect(rect, frame)
  if (!lit) return
  const scale = { x: leds.width / rect.width, y: leds.height / rect.height }
  context.drawImage(picture, lit.x, lit.y, lit.width, lit.height,
    (lit.x - rect.x) * scale.x, (lit.y - rect.y) * scale.y, lit.width * scale.x, lit.height * scale.y)
}
