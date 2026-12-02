import { useEffect, useId, useState } from 'react'
import { formatTimecode } from '../../VideoEditorPage/edit'
import type { PlaybackState, useDisplayPlayback } from '../../../lib/useDisplayPlayback'

const labels: Record<PlaybackState, string> = {
  idle: '', loading: 'Se pregătește…', ready: 'Pregătit', playing: 'În buclă, fără sunet',
  buffering: 'Se încarcă…', paused: 'Pauză', stopped: 'Oprit', error: '',
}

export default function SimulatorTransport({ playback, idleReason }: {
  playback: ReturnType<typeof useDisplayPlayback>
  /** Why there is nothing to play, shown while that is so. */
  idleReason: string
}) {
  const { first, second, visibleSlot, phase, items, index } = playback
  const hintId = useId()
  const [clock, setClock] = useState({ time: 0, duration: 0 })
  const current = items[index]
  // While the next clip loads, the visible video is still the previous one.
  const settled = phase === 'ready' || phase === 'playing' || phase === 'buffering' || phase === 'paused'

  useEffect(() => {
    const video = visibleSlot === 0 ? first.current : second.current
    if (!video) return
    function read() {
      const duration = Number.isFinite(video!.duration) ? video!.duration : 0
      setClock({ time: Math.min(video!.currentTime, duration), duration })
    }
    read()
    const events = ['timeupdate', 'durationchange', 'seeked', 'emptied']
    for (const event of events) video.addEventListener(event, read)
    return () => { for (const event of events) video.removeEventListener(event, read) }
  }, [first, second, visibleSlot])

  function seek(time: number) {
    playback.seek(time)
    setClock((value) => ({ ...value, time }))
  }

  return <div className="simulator-transport">
    <div className="simulator-actions">
      <button type="button" className="primary-button" disabled={!items.length} aria-describedby={items.length ? undefined : hintId}
        onClick={playback.active ? playback.pause : playback.play}>{playback.active ? 'Pauză' : 'Redă'}</button>
      {items.length > 1 && <>
        <button type="button" onClick={playback.previous}>Anterior</button>
        <button type="button" onClick={playback.next}>Următor</button>
      </>}
      <p className="num">{formatTimecode(clock.time)}<span className="unit"> din {formatTimecode(clock.duration)}</span></p>
    </div>
    <input className="simulator-scrubber" type="range" min={0} max={clock.duration || 1} step={0.04} value={clock.time}
      disabled={!settled || !clock.duration} aria-label="Poziția de redare"
      aria-valuetext={`${formatTimecode(clock.time)} din ${formatTimecode(clock.duration)}`}
      onChange={(event) => seek(Number(event.currentTarget.value))} />
    {!items.length && <p className="simulator-note" id={hintId}>{idleReason}</p>}
    {current && <p className="simulator-current">
      {items.length > 1 && <span className="num">{index + 1} / {items.length} · </span>}<strong>{current.name}</strong>
      <span role="status">{labels[phase] && ` · ${labels[phase]}`}</span>
    </p>}
    {playback.error && <p className="request-error" role="alert">{playback.error}</p>}
  </div>
}
