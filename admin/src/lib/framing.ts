import type { Fit } from './screenPreset'

export interface Size { width: number, height: number }
export interface Rect extends Size { x: number, y: number }

/** Source coordinates are upright display pixels, shared by preview and encoder. */
export function placement(sourceWidth: number, sourceHeight: number, region: Rect, fit: Fit) {
  const scale = fit === 'cover'
    ? Math.max(region.width / sourceWidth, region.height / sourceHeight)
    : Math.min(region.width / sourceWidth, region.height / sourceHeight)
  const sw = fit === 'cover' ? region.width / scale : sourceWidth
  const sh = fit === 'cover' ? region.height / scale : sourceHeight
  const dw = fit === 'cover' ? region.width : sourceWidth * scale
  const dh = fit === 'cover' ? region.height : sourceHeight * scale
  return {
    sx: (sourceWidth - sw) / 2, sy: (sourceHeight - sh) / 2, sw, sh,
    dx: region.x + (region.width - dw) / 2, dy: region.y + (region.height - dh) / 2, dw, dh,
  }
}
