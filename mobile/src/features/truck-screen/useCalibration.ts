import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import type { HdmiStatus, PatternPanel, TestPattern } from '../../../modules/hdmi-player'
import { useSession } from '../../auth/session'
import { releaseHdmi } from '../../lib/releaseHdmi'
import { panels } from './profile'
import type { TruckProfile } from './profile'
import { useProfileMode } from './useProfileMode'

let nextSession = 0

function patternPanels(profile: TruckProfile): PatternPanel[] {
  return panels.map(({ id, label, cm }) => {
    const rect = profile.panels[id]
    const radius = 0.42 * Math.min(cm.width, cm.height)
    return { label: label.toLocaleUpperCase('ro'), ...rect,
      radiusX: radius * rect.width / cm.width, radiusY: radius * rect.height / cm.height }
  })
}

/** Owns the HDMI output while the calibration screen is focused. It never plays video. */
export function useCalibration(profile: TruckProfile | null) {
  const [status, setStatus] = useState<HdmiStatus | null>(null)
  const [ready, setReady] = useState(false)
  const [pattern, setPattern] = useState<TestPattern>('off')
  const [error, setError] = useState('')
  const session = useRef<{ id: string; alive: boolean } | null>(null)
  const changes = useRef<Promise<void>>(Promise.resolve())

  useFocusEffect(useCallback(() => {
    const player = hdmiPlayer
    if (!player) return
    const current = { id: `calibration-${Date.now()}-${++nextSession}`, alive: true }
    session.current = current
    setStatus(null)
    setPattern('off')
    setError('')
    const listener = player.addListener('onStatus', (next) => {
      if (current.alive && next.sessionId === current.id) setStatus(next)
    })
    const revision = useSession.getState().revision
    const startup = player.start(current.id, useSession.getState().session?.expiresAt ?? null).then((next) => {
      if (!current.alive) return
      setStatus(next)
      setReady(true)
    }).catch(() => {
      if (current.alive) setError('HDMI nu a putut porni. Ieși din calibrare și încearcă din nou.')
    })
    const unsubscribe = useSession.subscribe((state) => {
      if (state.revision !== revision) dispose()
    })
    function dispose() {
      if (!current.alive) return
      current.alive = false
      listener.remove()
      unsubscribe()
      if (session.current === current) session.current = null
      setReady(false)
      void startup.then(() => releaseHdmi(player!, current.id))
    }
    return dispose
  }, []))

  // Runs one change after another so a fast series of taps can't land out of order.
  const run = useCallback((action: (id: string) => Promise<void>, failure: string) => {
    const current = session.current
    if (!current?.alive) return
    changes.current = changes.current.catch(() => {}).then(async () => {
      if (!current.alive) return
      await action(current.id)
      if (current.alive) setError('')
    }).catch(() => { if (current.alive) setError(failure) })
  }, [])

  useEffect(() => {
    const player = hdmiPlayer
    if (!ready || !player || !profile) return
    run((id) => player.setPattern(id, pattern, patternPanels(profile)),
      'Imaginea de test nu a putut fi afișată. Verifică legătura HDMI și încearcă din nou.')
  }, [ready, pattern, profile, run])

  const shown = status !== null && status.pattern !== 'off'
  useEffect(() => {
    if (!shown) return
    const tag = `calibration-wake-${Date.now()}`
    const activation = new AbortController()
    void activateKeepAwakeAsync(tag).then(() => {
      if (activation.signal.aborted) void deactivateKeepAwake(tag).catch(() => {})
    }).catch(() => {})
    return () => { activation.abort(); void deactivateKeepAwake(tag).catch(() => {}) }
  }, [shown])

  const setMode = useCallback((width: number, height: number) => {
    const player = hdmiPlayer
    if (player) run((id) => player.setMode(id, width, height), 'Ecranul nu a acceptat acest mod. Rămâne modul curent.')
  }, [run])
  useProfileMode(ready ? status : null, profile?.frame ?? null, setMode)

  return { status, ready, pattern, setPattern, setMode, error: status?.error || error }
}
