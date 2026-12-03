import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import type { HdmiPlacement, HdmiStatus } from '../../../modules/hdmi-player'
import { holdSession, useSession } from '../../auth/session'
import type { PlaylistItem, PlaylistStore } from './types'
import type { Size } from '../truck-screen/profile'
import { useProfileMode } from '../truck-screen/useProfileMode'

// Prepared clips are already in HDMI pixels, so a playlist always plays at 0,0 and 100%.
const playlistPlacement: HdmiPlacement = { x: 0, y: 0, scale: 1 }
const initialStatus: HdmiStatus = { sessionId: '', display: null, externalPlayback: false, playback: 'idle', error: null, index: null, count: 0,
  video: null, placement: playlistPlacement, modes: [], pattern: 'off' }
let nextSession = 0
let nextWake = 0
let cleanupWarning = ''
interface Session {
  id: string
  alive: boolean
  ready: boolean
  busy: boolean
  items: PlaylistItem[] | null
  /** The prepared files native holds, in order. */
  uris: string[] | null
  /** Play was sent after a rebuild; native has not reported the outcome yet. */
  resuming: boolean
  status: HdmiStatus
}
function detached(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error
    && (error.code === 'ERR_HDMI_PREPARE_FAILED' || error.code === 'ERR_HDMI_CANCELLED')
}
function playing(status: HdmiStatus) {
  return status.playback === 'playing' || status.playback === 'buffering'
}
function sameFiles(held: string[] | null, next: string[]) {
  return !!held && held.length === next.length && held.every((uri, index) => uri === next[index])
}

/** Plays prepared clips only. They are composed in HDMI pixels, so they always start at 0,0 and 1:1. */
export function useHdmiPlaylist(items: PlaylistItem[] | null, store: PlaylistStore, frame: Size | null) {
  const [status, setStatus] = useState(initialStatus)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [failedName, setFailedName] = useState('')
  const [wakeWarning, setWakeWarning] = useState('')
  // A rebuild made during playback passes through loading and ready. Counting it as playing
  // keeps the phone dimmed and awake instead of waking it for every edit.
  const [resuming, setResuming] = useState(false)
  const session = useRef<Session | null>(null)
  const latestItems = useRef(items)
  useEffect(() => { latestItems.current = items }, [items])

  const prepare = useCallback(async (current: Session, next: PlaylistItem[]) => {
    if (!hdmiPlayer || !current.alive || !current.ready || current.busy) throw new Error('Așteaptă pregătirea HDMI.')
    if (current.items === next) return
    const uris = next.map(store.uri)
    // Store reloads and unprepared additions keep the same files. Rebuilding would blank HDMI
    // and restart the clip. After an error native holds nothing, so retry always rebuilds.
    if (current.status.playback !== 'error' && sameFiles(current.uris, uris)) {
      current.items = next
      return
    }
    const currentId = current.items?.[current.status.index ?? 0]?.id
    const found = next.findIndex((item) => item.id === currentId)
    const startIndex = found >= 0 ? found : Math.min(current.status.index ?? 0, Math.max(0, next.length - 1))
    // An edit made during playback keeps the truck playing. Pause and Stop stay as they were.
    const resume = playing(current.status) && next.length > 0
    current.items = next
    current.uris = uris
    current.busy = true
    setBusy(true)
    setResuming(resume)
    setError('')
    setFailedName('')
    try {
      await hdmiPlayer.prepare(current.id, uris, startIndex)
      // A cable pulled during preparation leaves nothing to play on.
      if (resume && current.alive && current.status.display) {
        current.resuming = true
        await hdmiPlayer.play(current.id).catch(() => {
          current.resuming = false
          if (current.alive) setError('Lista s-a actualizat, dar redarea nu a putut reporni. Apasă Redă.')
        })
      }
    } catch (failure) {
      if (!detached(failure)) {
        current.ready = false
        if (current.alive) {
          setReady(false)
          setError('Videoclipurile nu au putut fi eliberate. Ieși din playlist și încearcă din nou.')
        }
        throw failure
      }
      // Native has detached ALL readers. Removal is safe even if another item failed.
    } finally {
      current.busy = false
      if (current.alive) {
        setBusy(false)
        if (!current.resuming) setResuming(false)
      }
    }
  }, [store])

  useFocusEffect(useCallback(() => {
    const player = hdmiPlayer
    if (!player) return
    const current: Session = {
      id: `playlist-${Date.now()}-${++nextSession}`, alive: true, ready: false, busy: false, items: null, uris: null, resuming: false,
      status: initialStatus,
    }
    session.current = current
    setStatus(initialStatus)
    setReady(false)
    setBusy(false)
    setResuming(false)
    setFailedName('')
    setError(cleanupWarning)
    cleanupWarning = ''
    let releaseHold: (() => void) | undefined
    const listener = player.addListener('onStatus', (next) => {
      if (!current.alive || next.sessionId !== current.id) return
      if (playing(next)) releaseHold ??= holdSession()
      if (current.resuming && (next.error || (next.playback !== 'loading' && next.playback !== 'ready'))) {
        current.resuming = false
        setResuming(false)
      }
      current.status = next
      setStatus(next)
      setFailedName(next.error && next.index !== null ? current.items?.[next.index]?.name ?? '' : '')
    })
    const revision = useSession.getState().revision
    const startup = player.start(current.id, null).then(async (next) => {
      if (!current.alive) return
      current.status = next
      setStatus(next)
      await player.setPlacement(current.id, playlistPlacement.x, playlistPlacement.y, playlistPlacement.scale)
      if (!current.alive) return
      current.ready = true
      setReady(true)
      if (latestItems.current) void prepare(current, latestItems.current).catch(() => {})
    }).catch(() => {
      if (current.alive) setError('HDMI nu a putut porni. Ieși din playlist și încearcă din nou.')
    })
    const unsubscribe = useSession.subscribe((state) => {
      if (state.revision !== revision) dispose()
    })
    function dispose() {
      if (!current.alive) return
      current.alive = false
      current.ready = false
      listener.remove()
      unsubscribe()
      if (session.current === current) {
        session.current = null
        setReady(false)
        setBusy(false)
        setResuming(false)
        setStatus(initialStatus)
      }
      // Do not wait for preparation: release cancels it. Permanent files stay on disk.
      void startup.then(async () => {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try { await player!.release(current.id); return } catch { /* Retry retained native resources. */ }
        }
        cleanupWarning = 'Redarea HDMI nu a putut fi închisă complet. Redeschide playlistul.'
      })
      releaseHold?.()
    }
    return dispose
  }, [prepare]))

  useEffect(() => {
    const current = session.current
    if (items && current?.alive && current.ready && !current.busy && current.items !== items) {
      void prepare(current, items).catch(() => {})
    }
    // busy: a list that changed during a transport action is prepared once the action ends.
  }, [items, ready, busy, prepare])

  const active = playing(status) || resuming
  const keepAwake = active && !(Platform.OS === 'ios' && status.externalPlayback)
  useEffect(() => {
    const current = session.current
    if (!keepAwake || !current?.alive || status.sessionId !== current.id) return
    const tag = `${current.id}-wake-${++nextWake}`
    const activation = new AbortController()
    setWakeWarning('')
    void activateKeepAwakeAsync(tag).then(() => {
      if (activation.signal.aborted || !current.alive) void deactivateKeepAwake(tag).catch(() => {})
    }).catch(() => {
      if (!activation.signal.aborted && current.alive) setWakeWarning('Telefonul nu a putut fi menținut treaz. Păstrează ecranul aprins pentru HDMI.')
    })
    return () => { activation.abort(); void deactivateKeepAwake(tag).catch(() => {}) }
  }, [keepAwake, status.sessionId])

  const setMode = useCallback((width: number, height: number) => {
    const current = session.current
    // A refused mode shows as a frame that differs from the calibration.
    if (current?.alive) void hdmiPlayer?.setMode(current.id, width, height).catch(() => {})
  }, [])
  useProfileMode(ready ? status : null, frame, setMode)

  async function replace(next: PlaylistItem[]) {
    const current = session.current
    if (!current?.alive) throw new Error('Sesiunea HDMI s-a încheiat.')
    await prepare(current, next)
    if (!current.alive) throw new Error('Sesiunea HDMI s-a încheiat.')
  }
  async function control(action: 'play' | 'pause' | 'stop' | 'next' | 'previous') {
    const current = session.current
    if (!hdmiPlayer || !current?.alive || !current.ready || current.busy || !current.items?.length) return
    current.busy = true
    setBusy(true)
    setError('')
    try {
      if (action === 'next' || action === 'previous') {
        const count = current.items.length
        const index = ((current.status.index ?? 0) + (action === 'next' ? 1 : -1) + count) % count
        await hdmiPlayer.skip(current.id, index)
      } else await hdmiPlayer[action](current.id)
    } catch {
      if (current.alive) setError('Redarea nu a putut fi actualizată. Verifică legătura HDMI.')
    } finally {
      current.busy = false
      if (current.alive) setBusy(false)
    }
  }
  return { status, ready, busy, active, failedName, replace, control,
    error: status.error || error || (keepAwake ? wakeWarning : '') }
}
