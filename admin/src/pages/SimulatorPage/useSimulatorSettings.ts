import { useState } from 'react'
import { decodeSignal, defaultSignal } from './truckScreen'
import type { TruckSignal } from './truckScreen'

export type GridLines = 'cabinets' | 'modules' | 'off'
export type Zoom = 'fit' | 'leds'

export interface SimulatorSettings {
  signal: TruckSignal
  grid: GridLines
  zoom: Zoom
  /** Whether the steps at the top are open. */
  guide: boolean
}

const storageKey = 'camioane.simulator.v1'

function defaultSettings(): SimulatorSettings {
  return { signal: defaultSignal(), grid: 'cabinets', zoom: 'fit', guide: true }
}

function decodeSettings(text: string | null): SimulatorSettings {
  const defaults = defaultSettings()
  if (text === null) return defaults
  const value: unknown = JSON.parse(text)
  if (typeof value !== 'object' || value === null) throw new Error('Invalid simulator settings')
  const stored = value as Record<string, unknown>
  const signal = decodeSignal(stored.signal)
  if (!signal) throw new Error('Invalid simulator signal')
  return {
    signal,
    grid: stored.grid === 'modules' || stored.grid === 'off' ? stored.grid : defaults.grid,
    zoom: stored.zoom === 'leds' ? 'leds' : defaults.zoom,
    guide: stored.guide !== false,
  }
}

function readSettings() {
  try {
    return { settings: decodeSettings(localStorage.getItem(storageKey)), error: '' }
  } catch {
    return { settings: defaultSettings(), error: 'Setările salvate nu au putut fi citite. Se folosesc valorile inițiale.' }
  }
}

export function useSimulatorSettings() {
  const [state, setState] = useState(readSettings)

  function update(change: Partial<SimulatorSettings>) {
    const settings = { ...state.settings, ...change }
    let error = ''
    try { localStorage.setItem(storageKey, JSON.stringify(settings)) } catch {
      error = 'Setările nu au putut fi salvate în acest browser. Modificarea este temporară.'
    }
    setState({ settings, error })
  }

  return { ...state, update }
}
