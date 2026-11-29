import type { Fit } from '../screen/screenLayout'
import { placement, resolutionLimits } from '../screen/screenLayout'
import type { Composition } from '../screen/types'

export type PanelId = 'left' | 'back' | 'right'
export interface Size { width: number; height: number }
export interface Rect extends Size { x: number; y: number }
export type PanelFits = Record<PanelId, Fit>

/** Where each whole LED panel reads the HDMI frame, in HDMI pixels. A setting of this phone. */
export interface TruckProfile {
  /** HDMI frame the panels were set against. Anything outside it never reaches the truck. */
  frame: Size
  panels: Record<PanelId, Rect>
  /** The owner confirmed the panels on the truck. */
  confirmed: boolean
}

// Measured by the owner on 2026-11-19, hardware_docs/Phone-HDMI-Playback.md. The physical shape,
// not the pixel rectangle, decides how a clip is fitted, so a circle stays round even when the
// controller scales the two axes differently.
export const panels: readonly { id: PanelId; label: string; cm: Size }[] = [
  { id: 'left', label: 'Stânga', cm: { width: 400, height: 200 } },
  { id: 'back', label: 'Spate', cm: { width: 200, height: 200 } },
  { id: 'right', label: 'Dreapta', cm: { width: 300, height: 200 } },
]

export const canvas: Size = { width: 2304, height: 512 }
/** "Version B": contiguous panels at 2.56 px/cm. The photos support it; only the truck confirms it. */
const nativePanels: Record<PanelId, Rect> = {
  left: { x: 0, y: 0, width: 1024, height: 512 },
  back: { x: 1024, y: 0, width: 512, height: 512 },
  right: { x: 1536, y: 0, width: 768, height: 512 },
}

/** Filling a panel is worth it only while the clip loses at most this share of one side. */
const maxCrop = 0.25

export const rectLimits = { position: 4096, minSize: 64, maxSize: 4096 }
/** A panel needs at least this much of its own HDMI pixels for a clip to be worth showing. */
const minVisible = 64

function mapPanels(transform: (rect: Rect) => Rect): Record<PanelId, Rect> {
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

export function defaultProfile(): TruckProfile {
  return { frame: { ...canvas }, panels: exactPanels(), confirmed: false }
}

export function validRect({ x, y, width, height }: Rect) {
  return [x, y, width, height].every(Number.isInteger)
    && Math.abs(x) <= rectLimits.position && Math.abs(y) <= rectLimits.position
    && [width, height].every((side) => side >= rectLimits.minSize && side <= rectLimits.maxSize)
}

function decodeRect(value: unknown): Rect | null {
  if (typeof value !== 'object' || value === null) return null
  const { x, y, width, height } = value as Record<string, unknown>
  if (typeof x !== 'number' || typeof y !== 'number' || typeof width !== 'number' || typeof height !== 'number') return null
  const rect = { x, y, width, height }
  return validRect(rect) ? rect : null
}

function decodeFrame(value: unknown): Size | null {
  if (typeof value !== 'object' || value === null) return null
  const { width, height } = value as Record<string, unknown>
  if (typeof width !== 'number' || typeof height !== 'number') return null
  return [width, height].every((side) => Number.isInteger(side) && side >= 64 && side <= 8192) ? { width, height } : null
}

export function decodeProfile(text: string | null): TruckProfile {
  if (text === null) return defaultProfile()
  const value: unknown = JSON.parse(text)
  if (typeof value !== 'object' || value === null) throw new Error('Invalid saved truck profile')
  const stored = value as Record<string, unknown>
  const rects = (typeof stored.panels === 'object' && stored.panels !== null ? stored.panels : {}) as Record<string, unknown>
  const frame = decodeFrame(stored.frame)
  const left = decodeRect(rects.left)
  const back = decodeRect(rects.back)
  const right = decodeRect(rects.right)
  if (!frame || !left || !back || !right) throw new Error('Invalid saved truck profile')
  return { frame, panels: { left, back, right }, confirmed: stored.confirmed === true }
}

export function sameSize(a: Size, b: Size) {
  return a.width === b.width && a.height === b.height
}

export function formatSize({ width, height }: Size) {
  return `${width} × ${height}`
}

/** The part of a panel the HDMI frame can reach; null when nothing useful does. */
export function visibleRect(rect: Rect, frame: Size): Rect | null {
  const x = Math.max(0, rect.x)
  const y = Math.max(0, rect.y)
  const width = Math.min(frame.width, rect.x + rect.width) - x
  const height = Math.min(frame.height, rect.y + rect.height) - y
  return width >= minVisible && height >= minVisible ? { x, y, width, height } : null
}

export interface PanelLoss { label: string; pixels: Size; cm: Size }
/** LEDs outside the HDMI frame stay dark; reported per panel so the owner knows before the show. */
export function lostPanels({ frame, panels: rects }: TruckProfile): PanelLoss[] {
  return panels.flatMap(({ id, label, cm }) => {
    const rect = rects[id]
    const visible = visibleRect(rect, frame)
    const pixels = { width: rect.width - (visible?.width ?? 0), height: rect.height - (visible?.height ?? 0) }
    if (!pixels.width && !pixels.height) return []
    return [{ label, pixels, cm: {
      width: Math.round(pixels.width * cm.width / rect.width), height: Math.round(pixels.height * cm.height / rect.height),
    } }]
  })
}

function even(value: number) { return value + value % 2 }

/** Why clips can't be prepared for this profile, or an empty string. */
export function profileProblem({ frame, panels: rects }: TruckProfile) {
  const missing = panels.filter(({ id }) => !visibleRect(rects[id], frame)).map(({ label }) => label)
  if (missing.length) return `${missing.join(', ')}: panoul este în afara cadrului HDMI de ${formatSize(frame)} px. Corectează calibrarea.`
  const size = outputSize({ frame, panels: rects })
  return size.width > resolutionLimits.max || size.height > resolutionLimits.max
    ? `Zona panourilor depășește ${resolutionLimits.max} px. Corectează calibrarea.` : ''
}

/** Prepared clips start at the frame's top-left corner and end at the last panel. H.264 needs even sides. */
export function outputSize({ frame, panels: rects }: Pick<TruckProfile, 'frame' | 'panels'>): Size {
  const visible = panels.flatMap(({ id }) => visibleRect(rects[id], frame) ?? [])
  return {
    width: even(Math.max(resolutionLimits.min, ...visible.map((rect) => rect.x + rect.width))),
    height: even(Math.max(resolutionLimits.min, ...visible.map((rect) => rect.y + rect.height))),
  }
}

/** The visible part of a panel in centimetres, so proportions are the physical ones. */
function visibleCm(rect: Rect, visible: Rect, cm: Size): Size {
  return { width: visible.width * cm.width / rect.width, height: visible.height * cm.height / rect.height }
}

/** Fills panels close to the clip's shape and keeps the whole clip on the others, like the square back. */
export function suggestFits(profile: TruckProfile, source: Size): PanelFits {
  function fit(id: PanelId): Fit {
    const { cm } = panels.find((panel) => panel.id === id)!
    const rect = profile.panels[id]
    const visible = visibleRect(rect, profile.frame)
    if (!visible) return 'contain'
    const area = visibleCm(rect, visible, cm)
    const ratio = (source.width / source.height) / (area.width / area.height)
    return 1 - Math.min(ratio, 1 / ratio) <= maxCrop ? 'cover' : 'contain'
  }
  return { left: fit('left'), back: fit('back'), right: fit('right') }
}

/** Identifies a prepared clip's picture: a different key means it no longer matches the truck. */
export function preparationKey(profile: TruckProfile, fits: PanelFits) {
  const size = outputSize(profile)
  return JSON.stringify([size.width, size.height, ...panels.map(({ id }) => {
    const rect = profile.panels[id]
    const visible = visibleRect(rect, profile.frame)
    return [rect, visible].map((area) => area && [area.x, area.y, area.width, area.height]).concat([[fits[id] === 'cover' ? 1 : 0]])
  })])
}

/** Three copies of one clip, each fitted to its panel's physical shape. */
export function composeFor(profile: TruckProfile, source: Size, fits: PanelFits): Composition {
  const problem = profileProblem(profile)
  if (problem) throw new Error(problem)
  return {
    ...outputSize(profile), sourceWidth: source.width, sourceHeight: source.height,
    regions: panels.map(({ id, cm }) => {
      const rect = profile.panels[id]
      const visible = visibleRect(rect, profile.frame)!
      const cmPerPixel = { x: cm.width / rect.width, y: cm.height / rect.height }
      const fitted = placement(source.width, source.height, { x: 0, y: 0, ...visibleCm(rect, visible, cm) }, fits[id])
      return {
        ...fitted,
        dx: visible.x + fitted.dx / cmPerPixel.x, dy: visible.y + fitted.dy / cmPerPixel.y,
        dw: fitted.dw / cmPerPixel.x, dh: fitted.dh / cmPerPixel.y,
      }
    }),
  }
}
