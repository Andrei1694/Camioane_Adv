import { formatFileSize } from '../../lib/file'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'expo-router'
import { ActionSheetIOS, ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import type { PlaybackState } from '../../../modules/hdmi-player'
import Button from '../../components/Button'
import Icon from '../../components/Icon'
import type { IconName } from '../../components/Icon'
import Screen from '../../components/Screen'
import FilePicker from '../../components/FilePicker'
import DimOverlay from '../../components/DimOverlay'
import { ListRow, ListSection } from '../../components/ListSection'
import Notice from '../../components/Notice'
import SegmentedControl from '../../components/SegmentedControl'
import Sheet from '../../components/Sheet'
import VanStrip from '../../components/VanStrip'
import { colors, radius, space, type } from '../../lib/theme'
import { selectionFeedback, useReduceMotion } from '../../lib/useMotion'
import { dimScreen } from '../../lib/screenBrightness'
import { useScreenDim } from '../../lib/useScreenDim'
import { formatSize, lostPanels, panels, profileProblem, sameSize } from '../truck-screen/profile'
import PanelLosses from '../truck-screen/PanelLosses'
import ClipPreview from './ClipPreview'
import PlaybackProgress from './PlaybackProgress'
import PlaybackSign from './PlaybackSign'
import ProgressBar from './ProgressBar'
import { usePlaylist } from './usePlaylist'
import type { PlaylistItem } from './types'

const labels: Record<PlaybackState, string> = {
  idle: 'Playlist gol', loading: 'Se pregătește redarea…', ready: 'Pregătit de redare',
  playing: 'Redare pe HDMI', buffering: 'Se încarcă…', paused: 'În pauză', stopped: 'Redare oprită', error: 'Eroare de redare',
}
const fitOptions = [{ id: 'cover', label: 'Umple' }, { id: 'contain', label: 'Încape tot' }] as const
const repeatOptions = [{ id: 'off', label: 'Fără repetare' }, { id: 'one', label: 'Videoclip' }, { id: 'all', label: 'Playlist' }] as const
type Menu = { kind: 'source' } | { kind: 'clip' | 'fit' | 'preview'; id: string } | { kind: 'library' }
interface Action { label: string; run: () => void; disabled?: boolean; destructive?: boolean }

function TransportKey({ name, label, disabled, onPress }: { name: IconName; label: string; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.key, (disabled || pressed) && styles.inactive]}>
    <Icon name={name} color={colors.ink} size={19} /><Text style={styles.keyLabel}>{label}</Text></Pressable>
}

// With an external screen connected, present the action list in the playlist's own phone view.
function PhoneActions({ title, actions, onClose }: { title: string; actions: Action[]; onClose: () => void }) {
  const [visible, setVisible] = useState(true)
  const next = useRef<(() => void) | null>(null)
  function select(action: Action) {
    if (Platform.OS !== 'ios') { action.run(); return }
    next.current = action.run
    setVisible(false)
  }
  function finish() { next.current?.() }
  return <Sheet title={title} visible={visible} onClose={onClose} onDismiss={finish}>
    <ListSection>{actions.map((action) => <ListRow key={action.label} label={action.label} disabled={action.disabled}
      destructive={action.destructive} onPress={() => select(action)} />)}</ListSection></Sheet>
}

export default function PlaylistScreen() {
  if (!hdmiPlayer) return <Screen><Notice message="Redarea HDMI este disponibilă în aplicația Camioane instalată pe un telefon compatibil. Browserul și Expo Go nu pot reda pe ecranele dubei." /></Screen>
  return <NativePlaylist />
}

function NativePlaylist() {
  const router = useRouter()
  const { fontScale } = useWindowDimensions()
  const playlist = usePlaylist()
  const { items, playable, pending, profile, hdmi, busy } = playlist
  const { status } = hdmi
  // Imports run while the truck plays, so transport waits only for the player itself.
  const locked = hdmi.busy
  const [menu, setMenu] = useState<Menu | null>(null)
  const reduced = useReduceMotion()
  const [fade] = useState(() => new Animated.Value(1))
  const { dimmed, dim, wake, error: dimError } = useScreenDim(hdmi.active, status.playback === 'playing')
  const editable = hdmi.ready && !busy && !!items && !!playable
  const prepared = !!playable?.length && ['ready', 'playing', 'buffering', 'paused', 'stopped'].includes(status.playback)
  const current = status.index === null ? undefined : playable?.[status.index]
  const item = menu && 'id' in menu ? items?.find((entry) => entry.id === menu.id) : undefined
  const problem = profile ? profileProblem(profile) : ''
  const frameChanged = !!profile && !!status.display && !sameSize(profile.frame, status.display)
  const suffix = current && status.index !== null ? ` · ${status.index + 1} / ${status.count}` : ''
  const stateLabel = status.playback === 'idle' && items?.length ? 'În așteptarea pregătirii' : labels[status.playback]

  useEffect(() => {
    if (reduced) { fade.setValue(1); return }
    fade.setValue(0.65)
    const animation = Animated.timing(fade, { toValue: 1, duration: 150, useNativeDriver: true })
    animation.start()
    return () => animation.stop()
  }, [fade, reduced, status.playback])

  function showActions(title: string, actions: Action[], fallback: Menu) {
    if (Platform.OS !== 'ios' || status.display) { setMenu(fallback); return }
    const destructive = actions.findIndex((entry) => entry.destructive)
    ActionSheetIOS.showActionSheetWithOptions({ title, options: [...actions.map((entry) => entry.label), 'Anulează'],
      cancelButtonIndex: actions.length, destructiveButtonIndex: destructive === -1 ? undefined : destructive,
      disabledButtonIndices: actions.flatMap((entry, index) => entry.disabled ? [index] : []), tintColor: colors.tint, userInterfaceStyle: 'light' },
    (index) => { if (actions[index] && !actions[index].disabled) actions[index].run() })
  }

  function clipActions(clip: PlaylistItem): Action[] {
    const index = items?.findIndex((entry) => entry.id === clip.id) ?? -1
    function move(delta: number) {
      selectionFeedback(reduced)
      setMenu(null)
      void playlist.move(index, index + delta)
    }
    return [{ label: 'Previzualizează', disabled: !editable || !playable?.includes(clip) || hdmi.active, run: () => setMenu({ kind: 'preview', id: clip.id }) },
      { label: 'Încadrare', disabled: !editable || !clip.fits, run: () => setMenu({ kind: 'fit', id: clip.id }) },
      { label: 'Mută mai sus', disabled: !editable || index <= 0, run: () => move(-1) },
      { label: 'Mută mai jos', disabled: !editable || index >= (items?.length ?? 0) - 1, run: () => move(1) },
      { label: 'Elimină', destructive: true, disabled: !editable, run: () => { setMenu(null); void playlist.remove(clip.id) } }]
  }
  const sources: Action[] = [
    { label: 'Adaugă din Poze', disabled: !editable, run: () => { setMenu(null); void playlist.addPhotos() } },
    { label: 'Adaugă din Fișierele telefonului', disabled: !editable, run: () => { setMenu(null); void playlist.addDocuments() } },
    { label: 'Adaugă din Fișiere (server)', disabled: !editable || playlist.preview || playlist.expired, run: () => setMenu({ kind: 'library' }) },
  ]
  function close() { setMenu(null) }
  function toggle() {
    selectionFeedback(reduced)
    void hdmi.control(hdmi.active ? 'pause' : 'play')
  }

  const iosLockHint = status.externalPlayback
    ? 'Folosește Întunecă, nu bloca telefonul. Blocat, clipul continuă pe HDMI, dar videoclipurile noi așteaptă deblocarea.'
    : 'Ține aplicația deschisă și folosește Întunecă pentru ecranul telefonului.'
  const sign = profile ? <PlaybackSign profile={profile} display={status.display} reduced={reduced} clip={hdmi.active ? current?.id : undefined} /> : null
  const clipFirst = fontScale > 1.3 && !!current
  return <Screen>
    {!clipFirst ? sign : null}
    <View style={styles.block}>
      <Animated.View style={{ opacity: fade }} accessibilityLiveRegion="polite">
        <Text style={styles.status}>{stateLabel}{suffix}</Text>
        {current ? <Text style={styles.clip}>{current.name}</Text> : <Text style={styles.body}>{items?.length ? 'Pregătește clipurile pentru panouri.' : 'Adaugă primul videoclip din Poze sau Fișiere.'}</Text>}
      </Animated.View>
      {current && prepared && hdmiPlayer && status.clipToken != null && !dimmed ?
        <PlaybackProgress key={`${status.sessionId}-${status.clipToken}`} player={hdmiPlayer} sessionId={status.sessionId}
          clipToken={status.clipToken} playing={hdmi.active} disabled={locked} /> : null}
      {clipFirst ? sign : null}
      <View style={playable?.length && fontScale <= 1.3 ? styles.transport : styles.block}>
        {playable?.length ? <Button label={hdmi.active ? 'Pauză' : 'Redă'} icon={hdmi.active ? 'pause.fill' : 'play.fill'} variant="filled"
          disabled={locked || !hdmi.ready || !prepared || (!hdmi.active && !status.display)} onPress={toggle} /> :
          <Button label="Pregătește pentru ecrane" variant="filled" disabled={!editable || !pending.length || !!problem} onPress={() => void playlist.preparePending()} />}
        <View style={[styles.secondary, !!playable?.length && fontScale <= 1.3 && styles.inlineKeys]}>
          <TransportKey name="backward.end.fill" label="Anterior" disabled={locked || !prepared} onPress={() => void hdmi.control('previous')} />
          <TransportKey name="forward.end.fill" label="Următor" disabled={locked || !prepared} onPress={() => void hdmi.control('next')} />
          <TransportKey name="stop.fill" label="Oprește" disabled={locked || !prepared} onPress={() => void hdmi.control('stop')} />
          {dimScreen !== null ? <TransportKey name="moon.fill" label="Întunecă" disabled={locked || status.playback !== 'playing'} onPress={() => void dim()} /> : null}
        </View>
      </View>
      {hdmiPlayer?.setRepeatMode ? <View style={styles.block}>
        <Text style={styles.status}>Repetare</Text>
        <SegmentedControl label="Repetare" options={repeatOptions} value={hdmi.repeatMode} disabled={!editable}
          onChange={(mode) => { if (mode !== hdmi.repeatMode) void hdmi.changeRepeat(mode) }} />
      </View> : <Text style={styles.foot}>Actualizează aplicația pentru opțiunile de repetare.</Text>}
      {status.playback === 'error' && editable ? <Button label="Reîncearcă pregătirea" onPress={() => void hdmi.replace([...(playable ?? [])]).catch(() => {})} /> : null}
    </View>
    {profile && !profile.confirmed ? <Notice message="Calibrare neconfirmată. Verifică poziția panourilor pe dubă." /> : null}
    {profile?.confirmed ? <Text style={styles.body}>Calibrare confirmată pe dubă.</Text> : null}
    {problem ? <Notice message={problem} fault /> : profile && lostPanels(profile).length ? <PanelLosses profile={profile} /> : null}
    {frameChanged && status.display ? <><Notice message="Modul HDMI diferă de cadrul salvat. Imaginea poate fi tăiată sau deplasată." />
      <Button label={`Pregătește pentru ${formatSize(status.display)}`} disabled={!editable} onPress={playlist.adoptFrame} /></> : null}
    <ListSection><ListRow label="Calibrare ecrane" icon="rectangle.split.3x1" disabled={busy} onPress={() => router.push('/calibration')} /></ListSection>
    {playlist.phase ? <ProgressBar label={playlist.phase} fraction={playlist.progress} onCancel={playlist.cancel} /> : null}
    {[playlist.profileError, playlist.error, hdmi.error && [hdmi.failedName, hdmi.error].filter(Boolean).join(' · '), dimError].map((message, index) =>
      message ? <Notice key={index} message={message} fault /> : null)}
    <ListSection title="Videoclipuri" action={<Button label="Adaugă videoclipuri" icon="plus" variant="plain" disabled={!editable}
      onPress={() => showActions('Adaugă videoclipuri', sources, { kind: 'source' })} />}>
      {!items && !playlist.error ? <ActivityIndicator accessibilityLabel="Se încarcă playlistul" /> : null}
      {items?.map((entry, index) => <ListRow key={entry.id} leading={String(index + 1).padStart(2, '0')} label={entry.name}
        detail={[formatFileSize(entry.size), entry.source === 'device' ? 'Din telefon' : 'Din Fișiere (server)',
          playable?.includes(entry) ? 'Pregătit' : entry.prepared ? 'De refăcut' : 'Nepregătit'].join(' · ')}
        current={current?.id === entry.id} disabled={!editable} onPress={() => showActions(entry.name, clipActions(entry), { kind: 'clip', id: entry.id })} />)}
    </ListSection>
    {!!pending.length && !!playable?.length ? <Button label={`Pregătește pentru ecrane (${pending.length})`} disabled={!editable || !!problem} onPress={() => void playlist.preparePending()} /> : null}
    {playlist.expired ? <Notice message="Sesiunea a expirat. Redarea locală poate continua. Când ieși din playlist, va trebui să te autentifici din nou." />
      : playlist.preview ? <Text style={styles.foot}>Fișierele de pe server necesită un cont conectat.</Text>
      : <Text style={styles.foot}>Cât timp aplicația e deschisă, verificăm serverul la fiecare 5 secunde. {hdmi.repeatMode === 'one'
        ? 'Videoclipurile noi se adaugă în playlist. Videoclipul ales continuă să se repete.'
        : 'Un MP4 nou din Fișiere pornește imediat ce e pregătit. După Pauză sau Oprește, așteaptă Redă.'} În timpul redării telefonul nu se blochează singur: folosește Întunecă.</Text>}
    <Text style={styles.foot}>Redare fără sunet. Deconectarea HDMI pune clipul pe pauză. Redarea se oprește când deschizi Calibrare ecrane sau ieși din cont.</Text>
    <Text style={styles.foot}>{Platform.OS === 'ios' ? iosLockHint : 'Pe Android 10 sau anterior, ține aplicația deschisă. Blocarea telefonului poate stinge HDMI.'}</Text>
    {menu?.kind === 'source' || (menu?.kind === 'clip' && item) ? <PhoneActions
      title={item?.name ?? 'Adaugă videoclipuri'} actions={item ? clipActions(item) : sources} onClose={close} /> : null}
    {menu?.kind === 'fit' && item?.fits && profile ? <Sheet title="Încadrare" onClose={close}>
      <Text style={styles.body}>{item.name}</Text><View style={styles.fitSign}><VanStrip profile={profile} fits={item.fits} /></View>
      {panels.map(({ id, label }) => <View key={id} style={styles.block}><Text style={styles.status}>{label}</Text>
        <SegmentedControl label={'Încadrare ' + label} value={item.fits![id]} options={fitOptions} disabled={!editable}
          onChange={(fit) => { if (item.fits && fit !== item.fits[id]) void playlist.setFits(item.id, { ...item.fits, [id]: fit }) }} /></View>)}
      <Text style={styles.foot}>Umple poate tăia marginile clipului. Încape tot păstrează imaginea întreagă, cu benzi libere.</Text></Sheet> : null}
    {menu?.kind === 'preview' && item?.prepared && profile ? <ClipPreview name={item.name} uri={playlist.clipUri(item)} size={item.prepared} profile={profile} onClose={close} /> : null}
    {menu?.kind === 'library' && !playlist.preview && !playlist.expired ? <Sheet title="Fișiere" onClose={close}>
      <FilePicker disabled={busy} selectedIds={items?.flatMap((entry) => entry.fileId ? [entry.fileId] : [])}
        onChoose={(file) => { close(); void playlist.addServer(file) }} /></Sheet> : null}
    {dimmed && profile ? <DimOverlay wake={wake} buffering={status.playback === 'buffering'} profile={profile} /> : null}
  </Screen>
}

const styles = StyleSheet.create({
  block: { gap: space.md }, status: { ...type.section, color: colors.ink }, clip: { ...type.headline, color: colors.ink },
  body: { ...type.body, color: colors.inkMuted, marginTop: space.xs }, foot: { ...type.meta, color: colors.inkMuted },
  transport: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center' },
  secondary: { flexDirection: 'row', flexGrow: 1, flexWrap: 'wrap', alignItems: 'center', gap: space.xs },
  inlineKeys: { flexBasis: 192 },
  key: { flexGrow: 1, minWidth: 44, minHeight: 48, justifyContent: 'center', alignItems: 'center', gap: space.xs },
  keyLabel: { ...type.caption, color: colors.ink }, inactive: { opacity: 0.5 }, fitSign: { backgroundColor: colors.sign, padding: space.lg, borderRadius: radius.group },
})
