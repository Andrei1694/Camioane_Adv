import type { RepeatMode } from '../../../modules/hdmi-player'
import type { PlaylistItem } from './types'

export interface RepeatPreference {
  mode: RepeatMode
  /** Selected clip first, then its successors in playback order, including wraparound. */
  clipOrder: string[]
}

export const defaultRepeat: RepeatPreference = { mode: 'all', clipOrder: [] }

export function decodeRepeat(value: unknown): RepeatPreference {
  if (!value || typeof value !== 'object' || !('mode' in value)) return defaultRepeat
  if (value.mode === 'off') return { mode: 'off', clipOrder: [] }
  if (value.mode !== 'one' || !('clipOrder' in value) || !Array.isArray(value.clipOrder)) return defaultRepeat
  return { mode: 'one', clipOrder: value.clipOrder.filter((id): id is string => typeof id === 'string') }
}

export function repeatIndex(order: string[], items: PlaylistItem[]) {
  const indexes = new Map(items.map((item, index) => [item.id, index]))
  for (const id of order) {
    const index = indexes.get(id)
    if (index !== undefined) return index
  }
  return 0
}

export function repeatPreference(mode: RepeatMode, items: PlaylistItem[], index: number): RepeatPreference {
  if (mode !== 'one') return { mode, clipOrder: [] }
  const ids = items.map((item) => item.id)
  return { mode, clipOrder: [...ids.slice(index), ...ids.slice(0, index)] }
}
