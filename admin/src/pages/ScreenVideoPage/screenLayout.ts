import type { RegionId, ScreenLayout } from '../../lib/screenPreset'

export const regionIds = ['left', 'middle', 'right'] as const
export const regionLabels: Record<RegionId, string> = {
  left: 'Stânga în editor', middle: 'Mijloc în editor', right: 'Dreapta în editor',
}

// Unconfirmed ViPlex widget sizes from hardware_docs/Phone-HDMI-Playback.md.
// The mapping from editor regions to physical truck sides still needs verification.
export const defaultLayout: ScreenLayout = {
  canvas: { width: 2304, height: 512 },
  regions: {
    left: { x: 0, y: 0, width: 1018, height: 512, fit: 'contain' },
    middle: { x: 1024, y: 0, width: 512, height: 512, fit: 'contain' },
    right: { x: 1585, y: 0, width: 719, height: 512, fit: 'contain' },
  },
}

export function screenFileName(original: string, presetName?: string) {
  const base = original.replace(/\.[^.]+$/, '') || original
  const preset = presetName?.trim().replace(/[/\\]/g, '-')
  return `${base} (ecran camion${preset ? ` – ${preset}` : ''}).mp4`
}
