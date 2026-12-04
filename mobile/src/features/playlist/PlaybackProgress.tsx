import { useEffect, useRef, useState } from 'react'
import { AppState, StyleSheet, Text, View } from 'react-native'
import type { GestureResponderEvent } from 'react-native'
import type { HdmiPlayer } from '../../../modules/hdmi-player'
import { colors, type } from '../../lib/theme'

interface PlaybackProgressProps {
  player: HdmiPlayer
  sessionId: string
  clipToken: number
  playing: boolean
  disabled: boolean
}

function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** Keyed by session and clip so a new clip also gets a new gesture. */
export default function PlaybackProgress({ player, sessionId, clipToken, playing, disabled }: PlaybackProgressProps) {
  const [progress, setProgress] = useState<{ position: number; duration: number } | null>(null)
  const [draft, setDraft] = useState<number | null>(null)
  const [seeking, setSeeking] = useState(false)
  const [error, setError] = useState(false)
  const [foreground, setForeground] = useState(AppState.currentState !== 'background')
  const dragging = useRef(false)
  const width = useRef(0)
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active')
      if (state !== 'active') {
        dragging.current = false
        setDraft(null)
      }
    })
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!foreground || seeking) return
    const closed = new AbortController()
    async function read() {
      const sample = await player.getProgress(sessionId, clipToken).catch(() => null)
      if (closed.signal.aborted) return
      setProgress(sample)
      // The duration may become available after preparation, even while paused.
      if (playing || !sample) refreshTimer.current = setTimeout(read, sample ? 250 : 500)
    }
    void read()
    return () => { closed.abort(); clearTimeout(refreshTimer.current) }
  }, [player, sessionId, clipToken, playing, foreground, seeking])

  if (!progress) return null
  const { position, duration } = progress
  const value = draft ?? position
  const percent = 100 * value / duration
  const enabled = foreground && !disabled && !seeking
  const time = `${formatTime(value)} / ${formatTime(duration)}`

  function timeAt(event: GestureResponderEvent) {
    return duration * Math.min(1, Math.max(0, event.nativeEvent.locationX / width.current))
  }
  function begin(event: GestureResponderEvent) {
    dragging.current = enabled && width.current > 0
    if (dragging.current) setDraft(timeAt(event))
    return true // Keep horizontal drags on the control inside the playlist's scroll view.
  }
  function cancel() {
    dragging.current = false
    setDraft(null)
  }
  async function seek(seconds: number) {
    setDraft(seconds)
    setSeeking(true)
    setError(false)
    try {
      const moved = await player.seek(sessionId, clipToken, seconds)
      if (moved) setProgress(await player.getProgress(sessionId, clipToken))
    } catch {
      setError(true)
    } finally {
      setSeeking(false)
      setDraft(null)
    }
  }
  function release(event: GestureResponderEvent) {
    if (!dragging.current || !enabled || width.current <= 0) { cancel(); return }
    dragging.current = false
    void seek(timeAt(event))
  }

  return <View>
    <Text accessible={false} style={styles.time}>{time}</Text>
    <View accessible accessibilityRole="adjustable" accessibilityLabel="Poziția în clip"
      accessibilityState={{ disabled: !enabled }} accessibilityValue={{ min: 0, max: 100, now: Math.round(percent), text: time }}
      accessibilityActions={[{ name: 'increment', label: 'Avansează 5 secunde' }, { name: 'decrement', label: 'Înapoi 5 secunde' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (enabled && (nativeEvent.actionName === 'increment' || nativeEvent.actionName === 'decrement')) {
          void seek(Math.max(0, Math.min(duration, value + (nativeEvent.actionName === 'increment' ? 5 : -5))))
        }
      }}
      onLayout={({ nativeEvent }) => { width.current = nativeEvent.layout.width }}
      onStartShouldSetResponder={() => enabled && width.current > 0} onResponderGrant={begin}
      onResponderMove={(event) => { if (dragging.current) setDraft(timeAt(event)) }}
      onResponderRelease={release} onResponderTerminate={cancel} onResponderTerminationRequest={() => false}
      style={[styles.control, disabled && styles.disabled]}>
      <View pointerEvents="none" style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
        <View style={[styles.thumb, { left: `${percent}%` }]} />
      </View>
    </View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>Poziția clipului nu a putut fi schimbată. Încearcă din nou.</Text> : null}
  </View>
}

const styles = StyleSheet.create({
  time: { ...type.meta, color: colors.inkMuted, fontVariant: ['tabular-nums'] },
  control: { height: 44, justifyContent: 'center' },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.separator },
  fill: { height: '100%', borderRadius: 3, backgroundColor: colors.tint },
  thumb: { position: 'absolute', top: -6, marginLeft: -8, width: 17, height: 17, borderRadius: 9, backgroundColor: colors.tint },
  disabled: { opacity: 0.5 },
  error: { ...type.meta, color: colors.fault },
})
