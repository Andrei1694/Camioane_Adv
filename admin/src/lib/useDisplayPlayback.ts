import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Size } from './framing'

export type PlaybackState = 'idle' | 'loading' | 'ready' | 'playing' | 'buffering' | 'paused' | 'stopped' | 'error'
export interface PlaybackItem { id: string, name: string, blob: Blob }
interface Status {
  items: PlaybackItem[]
  phase: PlaybackState
  index: number
  video: Size | null
  visibleSlot: number
  visible: boolean
  intent: boolean
  sizes: (Size | null)[]
  error: string
}
interface Player {
  items: PlaybackItem[]
  setItems: (items: PlaybackItem[], index: number, keepPlaying: boolean) => void
  index: number
  slot: number
  intent: boolean
  phase: PlaybackState
  play: () => void
  pause: () => void
  stop: () => void
  skip: (direction: number) => void
  seek: (seconds: number) => void
  preload: () => void
}

const initialStatus: Status = { items: [], phase: 'idle', index: 0, video: null, visibleSlot: 0, visible: false, intent: false, sizes: [null, null], error: '' }

function sameMedia(a?: PlaybackItem, b?: PlaybackItem) {
  return a?.id === b?.id && a?.blob === b?.blob
}

/** Plays a list in a loop with two muted videos, so the next clip is loaded before it is due. */
export function useDisplayPlayback(output: { window: Window } | null) {
  const first = useRef<HTMLVideoElement>(null)
  const second = useRef<HTMLVideoElement>(null)
  const player = useRef<Player | null>(null)
  const selection = useRef({ id: '', index: 0 })
  const [prepared, setPrepared] = useState({ items: initialStatus.items, keepPlaying: false })
  const hasItems = prepared.items.length > 0
  const [status, setStatus] = useState(initialStatus)
  const [pattern, setPattern] = useState(false)
  const [wakeWarning, setWakeWarning] = useState('')

  /** With keepPlaying, retain the current media and its position across playlist edits. */
  const prepare = useCallback((items: PlaybackItem[], keepPlaying = false) => {
    setPrepared({ items, keepPlaying })
  }, [])

  useEffect(() => {
    const elements = [first.current, second.current]
    if (!output || !elements[0] || !elements[1] || !hasItems) return
    const videos = elements as [HTMLVideoElement, HTMLVideoElement]
    const assigned: (PlaybackItem | undefined)[] = []
    const lifetime = new AbortController()
    const requests = { version: 0 }

    function publish(phase: PlaybackState, extra: Partial<Status> = {}) {
      if (lifetime.signal.aborted) return
      current.phase = phase
      const { items, index, intent } = current
      selection.current = { id: items[index].id, index }
      const update = { items, phase, index, intent, ...extra }
      setStatus((previous) => ({ ...previous, ...update }))
    }

    function fail(index: number) {
      if (lifetime.signal.aborted) return
      current.intent = false
      requests.version += 1
      videos.forEach((video) => video.pause())
      setPattern(false)
      publish('error', { visible: false, error: `„${current.items[index].name}” nu poate fi redat. Verifică fișierul MP4 sau alege un alt videoclip.` })
    }

    function assign(slot: number, item?: PlaybackItem, reload = false) {
      const video = videos[slot]
      const previous = assigned[slot]
      video.loop = current.items.length === 1
      if (!reload && sameMedia(item, previous)) return
      video.pause()
      if (previous) URL.revokeObjectURL(video.src)
      assigned[slot] = item
      if (item) {
        video.dataset.itemId = item.id
        video.muted = true
        video.src = URL.createObjectURL(item.blob)
      } else {
        delete video.dataset.itemId
        video.removeAttribute('src')
      }
      video.load()
    }

    function metadata(slot: number) {
      const video = videos[slot]
      if (!video.videoWidth || !video.videoHeight) return
      const size = { width: video.videoWidth, height: video.videoHeight }
      if (lifetime.signal.aborted) return
      setStatus((previous) => ({ ...previous,
        video: slot === current.slot ? size : previous.video,
        sizes: previous.sizes.map((value, index) => index === slot ? size : value),
      }))
    }

    function play() {
      if (lifetime.signal.aborted || output!.window.closed) return
      current.intent = true
      const slot = current.slot
      const video = videos[slot]
      if (video.error) assign(slot, current.items[current.index], true)
      const attempt = ++requests.version
      publish('loading', { error: '' })
      void video.play().catch(() => {
        if (!lifetime.signal.aborted && current.intent && requests.version === attempt && current.slot === slot) fail(current.index)
      })
    }

    function pause() {
      current.intent = false
      requests.version += 1
      videos.forEach((video) => video.pause())
      if (current.phase !== 'error' && current.phase !== 'stopped') publish('paused')
    }

    function stop() {
      current.intent = false
      requests.version += 1
      videos.forEach((video) => video.pause())
      current.index = 0
      current.slot = 0
      assign(0, current.items[0])
      videos[0].currentTime = 0
      setPattern(false)
      publish('stopped', { visible: false, visibleSlot: 0, error: '', video: null })
      metadata(0)
    }

    function skip(direction: number) {
      const { items } = current
      requests.version += 1
      videos[current.slot].pause()
      const index = (current.index + direction + items.length) % items.length
      const slot = 1 - current.slot
      current.index = index
      current.slot = slot
      assign(slot, items[index])
      videos[slot].currentTime = 0
      publish('loading', { error: '', video: null })
      if (videos[slot].error) {
        fail(index)
        return
      }
      metadata(slot)
      if (current.intent) play()
      else {
        publish(videos[slot].readyState >= 2 ? 'ready' : 'loading', { visibleSlot: slot, visible: false })
      }
    }

    function seek(seconds: number) {
      videos[current.slot].currentTime = seconds
    }

    function preload() {
      if (lifetime.signal.aborted) return
      const { items } = current
      assign(1 - current.slot, items.length > 1 ? items[(current.index + 1) % items.length] : undefined)
    }

    function setItems(items: PlaybackItem[], index: number, keepPlaying: boolean) {
      const previous = current.items[current.index]
      current.items = items
      current.index = index
      if (keepPlaying && sameMedia(previous, items[index])) {
        videos[current.slot].loop = items.length === 1
        publish(current.phase)
        return
      }
      const resume = keepPlaying && current.intent
      requests.version += 1
      videos[current.slot].pause()
      current.intent = false
      current.slot = 0
      current.phase = 'loading'
      setStatus({ ...initialStatus, items, index, phase: 'loading' })
      assign(0, items[index], true)
      preload()
      if (resume) play()
    }

    const current: Player = { items: [], setItems, index: 0, slot: 0, intent: false, phase: 'loading', play, pause, stop, skip, seek, preload }
    player.current = current

    const cleanups = videos.map((video, slot) => {
      function onMetadata() { metadata(slot) }
      function onReady() {
        if (slot !== current.slot || current.phase === 'error') return
        metadata(slot)
        if (!current.intent && current.phase === 'loading') publish('ready')
      }
      function onPlaying() {
        if (slot !== current.slot || !current.intent) { video.pause(); return }
        metadata(slot)
        publish('playing', { visibleSlot: slot, visible: true })
      }
      function onWaiting() {
        if (slot === current.slot && current.intent) publish('buffering')
      }
      function onPause() {
        // Delayed events from an earlier pause must not override a newer Play.
        if (slot === current.slot && video.paused && !video.ended && current.intent) {
          current.intent = false
          publish('paused')
        }
      }
      function onEnded() {
        if (slot === current.slot && current.intent) skip(1)
      }
      function onError() {
        // Report preloaded failures when that item becomes current.
        if (slot === current.slot && video.error) fail(current.index)
      }
      const handlers = { loadedmetadata: onMetadata, loadeddata: onReady, canplay: onReady, playing: onPlaying,
        waiting: onWaiting, pause: onPause, ended: onEnded, error: onError }
      for (const [name, handler] of Object.entries(handlers)) video.addEventListener(name, handler)
      return () => {
        for (const [name, handler] of Object.entries(handlers)) video.removeEventListener(name, handler)
      }
    })
    return () => {
      lifetime.abort()
      current.intent = false
      if (player.current === current) player.current = null
      cleanups.forEach((cleanup) => cleanup())
      videos.forEach((_video, slot) => assign(slot, undefined))
    }
  }, [output, hasItems])

  useEffect(() => {
    const { items, keepPlaying } = prepared
    const found = items.findIndex((item) => item.id === selection.current.id)
    const index = found >= 0 ? found : Math.min(selection.current.index, Math.max(0, items.length - 1))
    selection.current = { id: items[index]?.id ?? '', index }
    if (player.current) player.current.setItems(items, index, keepPlaying)
    else setStatus({ ...initialStatus, items, index, phase: items.length ? 'ready' : 'idle' })
    setPattern(false)
  }, [output, prepared])

  // Refill the old slot only after React has made the new video visible.
  useLayoutEffect(() => {
    if (status.visibleSlot === player.current?.slot) player.current.preload()
  }, [status.visible, status.visibleSlot, status.index, status.items])

  const active = status.intent
  useEffect(() => {
    if (!active || !output) return
    const popup = output.window
    const lifetime = new AbortController()
    const pending: { lock: WakeLockSentinel | null, requesting: boolean } = { lock: null, requesting: false }
    const warning = 'Ecranul nu a putut fi menținut treaz. Păstrează fereastra de redare vizibilă și verifică setările de repaus ale calculatorului.'
    async function acquire() {
      if (lifetime.signal.aborted || pending.requesting || pending.lock && !pending.lock.released) return
      pending.requesting = true
      try {
        if (!popup.navigator.wakeLock) throw new Error('Wake lock unavailable')
        const acquired = await popup.navigator.wakeLock.request('screen')
        if (lifetime.signal.aborted) { void acquired.release().catch(() => {}); return }
        pending.lock = acquired
        setWakeWarning('')
        acquired.addEventListener('release', () => { if (!lifetime.signal.aborted) setWakeWarning(warning) }, { once: true })
      } catch { if (!lifetime.signal.aborted) setWakeWarning(warning) }
      finally { pending.requesting = false }
    }
    function visible() { if (popup.document.visibilityState === 'visible') void acquire() }
    void acquire()
    popup.document.addEventListener('visibilitychange', visible)
    return () => {
      lifetime.abort()
      popup.document.removeEventListener('visibilitychange', visible)
      void pending.lock?.release().catch(() => {})
    }
  }, [active, output])

  function play() { player.current?.play() }
  function pause() { player.current?.pause() }
  function stop() {
    setPattern(false)
    if (player.current) player.current.stop()
    else setStatus({ ...initialStatus, items: prepared.items, phase: hasItems ? 'stopped' : 'idle' })
  }
  function next() { player.current?.skip(1) }
  function previous() { player.current?.skip(-1) }
  function seek(seconds: number) { player.current?.seek(seconds) }

  return { ...status, first, second, active, pattern, setPattern, wakeWarning: active ? wakeWarning : '',
    prepare, play, pause, stop, next, previous, seek }
}
