import { useEffect, useState } from 'react'
import { Modal, StyleSheet, Text, View } from 'react-native'
import { screenMedia } from '../../../modules/screen-video/index'
import Button from '../../components/Button'
import Screen from '../../components/Screen'
import { colors, type } from '../../lib/theme'
import Preview from '../screen/Preview'
import { mediaError } from '../screen/types'
import { formatSize, panels, visibleRect } from '../truck-screen/profile'
import type { Size, TruckProfile } from '../truck-screen/profile'

let nextPreview = 0

interface ClipPreviewProps {
  name: string
  uri: string
  size: Size
  profile: TruckProfile
  onClose: () => void
}

/** Plays the prepared file itself on the phone, so what it shows is what HDMI gets. */
export default function ClipPreview({ name, uri, size, profile, onClose }: ClipPreviewProps) {
  const [sessionId, setSessionId] = useState('')
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const media = screenMedia
    if (!media) return
    const id = `clip-preview-${Date.now()}-${++nextPreview}`
    const closed = new AbortController()
    const listener = media.addListener('onPlayback', (event) => {
      if (closed.signal.aborted || event.id !== id) return
      setPlaying(event.playing)
      if (event.error) setError(event.error)
    })
    media.open(id, uri).then(() => { if (!closed.signal.aborted) setSessionId(id) })
      .catch((failure: unknown) => { if (!closed.signal.aborted) setError(mediaError(failure)) })
    return () => {
      closed.abort()
      listener.remove()
      void media.release(id).catch(() => {})
    }
  }, [uri])

  function toggle() {
    const operation = playing ? screenMedia?.pause(sessionId) : screenMedia?.play(sessionId)
    operation?.catch((failure: unknown) => setError(mediaError(failure)))
  }

  return <Modal visible animationType="slide" onRequestClose={onClose}>
    <Screen>
      <Text style={styles.title} accessibilityRole="header">Previzualizare pe ecrane</Text>
      <Text style={styles.body} selectable>{name}</Text>
      <View style={styles.canvas}>
        <Preview sessionId={sessionId} resolution={size} />
        {panels.map(({ id, label }) => {
          const area = visibleRect(profile.panels[id], profile.frame)
          return area ? <View key={id} pointerEvents="none" accessibilityLabel={label} style={[styles.outline, {
            left: `${area.x / size.width * 100}%`, top: `${area.y / size.height * 100}%`,
            width: `${area.width / size.width * 100}%`, height: `${area.height / size.height * 100}%`,
          }]} /> : null
        })}
      </View>
      <Text style={styles.muted}>{formatSize(size)} px. Contururile arată, de la stânga la dreapta: {panels.map(({ label }) => label.toLocaleLowerCase('ro')).join(', ')}. Pe dubă nu apar.</Text>
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
      <Button label={playing ? 'Pauză' : 'Redă pe telefon'} disabled={!sessionId} onPress={toggle} />
      <Button label="Închide previzualizarea" onPress={onClose} />
    </Screen>
  </Modal>
}

const styles = StyleSheet.create({
  title: { ...type.title, color: colors.text }, body: { ...type.body, color: colors.text },
  muted: { ...type.meta, color: colors.muted }, error: { ...type.body, color: colors.danger },
  canvas: { position: 'relative', overflow: 'hidden', backgroundColor: '#000' },
  outline: { position: 'absolute', borderWidth: 1, borderColor: colors.data },
})
