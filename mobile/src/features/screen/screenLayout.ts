export interface Resolution { width: number; height: number }

export const resolutionLimits = { min: 64, max: 4096 }

export type Fit = 'cover' | 'contain'

export function formatResolution({ width, height }: Resolution) {
  return `${width} × ${height}`
}

/** Source coordinates are upright display pixels, shared by preview and encoder. */
export function placement(sourceWidth: number, sourceHeight: number, region: { x: number, y: number, width: number, height: number }, fit: Fit) {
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
