import { useState } from 'react'
import { useRouter } from 'expo-router'
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import type { PlaybackState } from '../../../modules/hdmi-player'
import Button from '../../components/Button'
import Screen from '../../components/Screen'
import FilePicker from '../../components/FilePicker'
import DimOverlay from '../../components/DimOverlay'
import RadioOption from '../../components/RadioOption'
import { colors, type } from '../../lib/theme'
import { dimScreen } from '../../lib/screenBrightness'
import { useScreenDim } from '../../lib/useScreenDim'
import type { Fit } from '../screen/screenLayout'
import { formatSize, panels, profileProblem, sameSize } from '../truck-screen/profile'
import type { PanelFits } from '../truck-screen/profile'
import PanelLosses from '../truck-screen/PanelLosses'
import ClipPreview from './ClipPreview'
import { usePlaylist } from './usePlaylist'
import type { PlaylistItem } from './types'

const labels: Record<PlaybackState, string> = {
  idle: 'Adaugă videoclipuri pentru a începe.', loading: 'Se pregătește playlistul…', ready: 'Pregătit · Apasă Redă',
  playing: 'Redare pe HDMI · În buclă · Fără sunet', buffering: 'Se încarcă…', paused: 'Pauză · Apasă Redă',
  stopped: 'Oprit · Ieșirea HDMI este neagră', error: 'Un videoclip nu poate fi redat.',
}

const fitLabels: Record<Fit, string> = { cover: 'umple, taie marginile', contain: 'încape tot, cu benzi negre' }

function preparationLabel(item: PlaylistItem, ready: boolean) {
  if (ready && item.prepared) return `Pregătit pentru ecrane · ${formatSize(item.prepared)} px`
  return item.prepared ? 'De refăcut: calibrarea sau încadrarea s-a schimbat' : 'Nepregătit pentru ecrane'
}

export default function PlaylistScreen() {
  const router = useRouter()
  const playlist = usePlaylist()
  const { items, playable, pending, profile, hdmi, busy } = playlist
  const { status } = hdmi
  const [library, setLibrary] = useState(false)
  const [framing, setFraming] = useState('')
  const [previewed, setPreviewed] = useState<PlaylistItem | null>(null)
  const { dimmed, dim, wake, error: dimError } = useScreenDim(hdmi.active, status.playback === 'playing')
  const prepared = !!playable?.length && ['ready', 'playing', 'buffering', 'paused', 'stopped'].includes(status.playback)
  const editable = hdmi.ready && !busy && items !== null && playable !== null
  const currentId = status.index !== null ? playable?.[status.index]?.id : undefined
  const problem = profile ? profileProblem(profile) : ''
  const frameChanged = !!profile && !!status.display && !sameSize(profile.frame, status.display)
  return <Screen>
    <Text style={styles.title} accessibilityRole="header">Playlist HDMI</Text>
    <Text style={styles.body}>Videoclipurile din telefon și din Fișiere se pregătesc pentru cele trei ecrane, rămân pe telefon și se redau în ordine, în buclă. Telefonul afișează doar comenzile.</Text>
    {!hdmiPlayer ? <Text style={styles.muted}>Playlistul HDMI este disponibil în versiunea de dezvoltare Camioane instalată pe un telefon compatibil. Nu este disponibil în browser sau Expo Go.</Text> : <>
      <View style={styles.section} accessibilityLiveRegion="polite">
        <Text style={styles.heading} accessibilityRole="header">Ecran extern</Text>
        <Text style={styles.body}>{status.display?.name ?? 'Niciun ecran extern conectat'}</Text>
        <Text style={styles.muted}>{status.display ? `${status.display.width} × ${status.display.height} pixeli` : 'Conectează telefonul printr-un adaptor HDMI compatibil.'}</Text>
        <Text style={styles.body}>{labels[status.playback]}</Text>
        {status.index !== null ? <Text style={styles.muted}>{status.index + 1} / {status.count} · {playable?.[status.index]?.name}</Text> : null}
      </View>
      <View style={styles.section}>
        <Button label={hdmi.active ? 'Pauză' : 'Redă'} variant="primary" disabled={busy || !hdmi.ready || !prepared || (!hdmi.active && !status.display)} onPress={() => void hdmi.control(hdmi.active ? 'pause' : 'play')} />
        <Button label="Oprește" disabled={busy || !prepared} onPress={() => void hdmi.control('stop')} />
        <View style={styles.row}>
          <Button label="Anterior" disabled={busy || !prepared} onPress={() => void hdmi.control('previous')} />
          <Button label="Următor" disabled={busy || !prepared} onPress={() => void hdmi.control('next')} />
        </View>
        {dimScreen !== null ? <Button label="Întunecă ecranul telefonului" disabled={busy || status.playback !== 'playing'} onPress={() => void dim()} /> : null}
        {status.playback === 'error' && editable ? <Button label="Reîncearcă pregătirea" onPress={() => void hdmi.replace([...playable]).catch(() => {})} /> : null}
      </View>
      {profile ? <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">Ecranele dubei</Text>
        <Text style={profile.confirmed ? styles.body : styles.error}>{profile.confirmed
          ? `Calibrare confirmată pe dubă · cadru ${formatSize(profile.frame)} px`
          : `Calibrare neconfirmată pe dubă · cadru ${formatSize(profile.frame)} px. Pozițiile sunt o estimare.`}</Text>
        {problem ? <Text style={styles.error} accessibilityRole="alert">{problem}</Text> : <PanelLosses profile={profile} />}
        {frameChanged ? <>
          <Text style={styles.error} accessibilityRole="alert">Modul HDMI curent ({formatSize(status.display!)} px) diferă de cel calibrat. Clipurile pot apărea tăiate sau deplasate.</Text>
          <Button label={`Pregătește pentru ${formatSize(status.display!)}`} disabled={!editable} onPress={playlist.adoptFrame} />
        </> : null}
        {playlist.profileError ? <Text style={styles.error} accessibilityRole="alert">{playlist.profileError}</Text> : null}
        <Button label="Calibrare ecrane" disabled={busy} onPress={() => router.push('/calibration')} />
      </View> : null}
      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">Videoclipuri · {items?.length ?? 0}</Text>
        {!items && !playlist.error ? <ActivityIndicator accessibilityLabel="Se încarcă playlistul" /> : null}
        {items?.length === 0 ? <Text style={styles.muted}>Playlistul este gol. Adaugă videoclipuri din Poze, din telefon sau din Fișiere (server).</Text> : null}
        {pending.length ? <>
          <Text style={styles.error} accessibilityLiveRegion="polite">{pending.length} din {items?.length} videoclipuri nu sunt pregătite și nu se redau.</Text>
          <Button label={`Pregătește pentru ecrane (${pending.length})`} variant="primary" disabled={!editable || !!problem} onPress={() => void playlist.preparePending()} />
        </> : null}
        {items?.map((item, index) => {
          const ready = !!playable?.includes(item)
          return <View key={item.id} style={[styles.item, currentId === item.id && styles.current]}>
            <Text style={styles.label} selectable>{index + 1}. {item.name}{currentId === item.id ? ' · Curent' : ''}</Text>
            <Text style={styles.muted}>{(item.size / 1024 / 1024).toFixed(1)} MB · {item.source === 'device' ? 'Din telefon' : 'Din Fișiere (server)'}</Text>
            <Text style={ready ? styles.muted : styles.error}>{preparationLabel(item, ready)}</Text>
            <View style={styles.row}>
              <ItemAction label="↑ Sus" accessibilityLabel={`Mută ${item.name} mai sus`} disabled={!editable || index === 0} onPress={() => void playlist.move(index, index - 1)} />
              <ItemAction label="↓ Jos" accessibilityLabel={`Mută ${item.name} mai jos`} disabled={!editable || index === items.length - 1} onPress={() => void playlist.move(index, index + 1)} />
              <ItemAction label="Încadrare" accessibilityLabel={`Încadrarea pentru ${item.name}`} disabled={!editable || !item.fits} onPress={() => setFraming(framing === item.id ? '' : item.id)} />
              <ItemAction label="Previzualizează" accessibilityLabel={`Previzualizează ${item.name}`} disabled={!editable || !ready || hdmi.active} onPress={() => setPreviewed(item)} />
              <ItemAction label="Elimină" accessibilityLabel={`Elimină ${item.name} din playlist`} disabled={!editable} onPress={() => void playlist.remove(item.id)} />
            </View>
            {framing === item.id && item.fits ? <FitOptions fits={item.fits} disabled={!editable} onChange={(fits) => void playlist.setFits(item.id, fits)} /> : null}
          </View>
        })}
        <Button label="Adaugă din Poze" disabled={!editable} onPress={() => void playlist.addPhotos()} />
        <Button label="Adaugă din Fișierele telefonului" disabled={!editable} onPress={() => void playlist.addDocuments()} />
        <Button label="Adaugă din Fișiere (server)" disabled={!editable || playlist.preview || playlist.expired} onPress={() => {
          void hdmi.control('pause')
          setLibrary(true)
        }} />
        {playlist.preview ? <Text style={styles.muted}>Fișierele de pe server nu sunt disponibile în contul de previzualizare.</Text> : null}
        {playlist.expired ? <Text style={styles.body} accessibilityLiveRegion="polite">Sesiunea a expirat. Poți reda clipurile salvate până ieși din playlist. Pentru fișiere de pe server, ieși și autentifică-te din nou.</Text> : null}
        <Text style={styles.muted}>După orice modificare a listei, apasă Redă din nou. Păstrează aplicația deschisă cât timp se pregătesc clipurile.</Text>
      </View>
      {playlist.phase ? <View style={styles.section} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.data} />
        <Text style={styles.body}>{playlist.phase} {Math.round(playlist.progress * 100)}%</Text>
        <View accessibilityRole="progressbar" accessibilityLabel="Progresul operației"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(playlist.progress * 100) }} style={styles.track}>
          <View style={[styles.fill, { width: `${playlist.progress * 100}%` }]} />
        </View>
        <Button label="Anulează" onPress={playlist.cancel} />
      </View> : null}
      {playlist.error ? <Text style={styles.error} accessibilityRole="alert">{playlist.error}</Text> : null}
      {hdmi.error ? <Text style={styles.error} accessibilityRole="alert">{hdmi.failedName ? `„${hdmi.failedName}”: ` : ''}{hdmi.error}</Text> : null}
      {dimError ? <Text style={styles.error} accessibilityRole="alert">{dimError}</Text> : null}
      {previewed && profile && previewed.prepared ? <ClipPreview name={previewed.name} uri={playlist.clipUri(previewed)} size={previewed.prepared}
        profile={profile} onClose={() => setPreviewed(null)} /> : null}
      <Text style={styles.muted}>{Platform.OS === 'ios'
        ? 'Pe iPhone, păstrează aplicația deschisă cât redai și folosește întunecarea ecranului. Redarea cu altă aplicație deschisă sau cu telefonul blocat nu este verificată pe ecranele dubei.'
        : 'Pe Android 11 și versiunile mai noi, redarea continuă pe ecranul principal sau în altă aplicație. Pe versiunile mai vechi, păstrează aplicația deschisă. Blocarea telefonului poate stinge HDMI; folosește întunecarea ecranului.'} Ține apăsat o secundă pentru a reveni la comenzi. Deconectarea HDMI pune redarea pe pauză. Reconectează și apasă Redă. După ce ai pornit redarea, poți folosi playlistul și după expirarea sesiunii. Redarea se oprește când ieși din playlist sau din cont.</Text>
    </>}
    <Button label="Înapoi" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
    {library && !playlist.preview && !playlist.expired ? <Modal visible animationType="slide" onRequestClose={() => setLibrary(false)}>
      <Screen>
        <Button label="Închide Fișiere" onPress={() => setLibrary(false)} />
        <FilePicker disabled={busy} actionLabel="Adaugă în playlist" selectedIds={items?.flatMap((item) => item.fileId ? [item.fileId] : [])}
          onChoose={(file) => { setLibrary(false); void playlist.addServer(file) }} />
      </Screen>
    </Modal> : null}
    {dimmed ? <DimOverlay wake={wake} buffering={status.playback === 'buffering'} romanian /> : null}
  </Screen>
}

function FitOptions({ fits, disabled, onChange }: { fits: PanelFits; disabled: boolean; onChange: (fits: PanelFits) => void }) {
  return <View style={styles.fits}>
    {panels.map(({ id, label }) => <View key={id} accessibilityRole="radiogroup" accessibilityLabel={`Încadrare ${label}`}>
      <Text style={styles.label}>{label}</Text>
      {(['cover', 'contain'] as const).map((fit) => <RadioOption key={fit} label={fitLabels[fit]} accessibilityLabel={`${label}: ${fitLabels[fit]}`}
        checked={fits[id] === fit} disabled={disabled} onPress={() => { if (fits[id] !== fit) onChange({ ...fits, [id]: fit }) }} />)}
    </View>)}
  </View>
}

function ItemAction({ label, accessibilityLabel, disabled, onPress }: {
  label: string; accessibilityLabel: string; disabled: boolean; onPress: () => void
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress} style={[styles.itemAction, disabled && styles.disabled]}>
    <Text style={styles.label}>{label}</Text>
  </Pressable>
}
const styles = StyleSheet.create({
  title: { ...type.title, color: colors.text }, heading: { ...type.section, color: colors.text },
  body: { ...type.body, color: colors.text }, label: { ...type.label, color: colors.text },
  muted: { ...type.meta, color: colors.muted }, error: { ...type.body, color: colors.danger },
  section: { gap: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  item: { gap: 8, padding: 12, borderWidth: 1, borderColor: colors.border },
  current: { borderColor: colors.data, backgroundColor: colors.frame },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, fits: { gap: 8 },
  itemAction: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, justifyContent: 'center', borderWidth: 1, borderColor: colors.controlBorder },
  disabled: { opacity: 0.4 }, track: { height: 6, backgroundColor: colors.border },
  fill: { height: '100%', backgroundColor: colors.data },
})
