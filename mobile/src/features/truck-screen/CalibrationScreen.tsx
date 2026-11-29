import { useState } from 'react'
import { useRouter } from 'expo-router'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import type { TestPattern } from '../../../modules/hdmi-player'
import Button from '../../components/Button'
import NumericField from '../../components/NumericField'
import PixelSteps from '../../components/PixelSteps'
import RadioOption from '../../components/RadioOption'
import Screen from '../../components/Screen'
import { colors, type } from '../../lib/theme'
import { exactPanels, formatSize, panels, profileProblem, rectLimits, sameSize, stretchedPanels, validRect } from './profile'
import type { PanelId, Rect, TruckProfile } from './profile'
import PanelLosses from './PanelLosses'
import { useCalibration } from './useCalibration'
import { useTruckProfile } from './useTruckProfile'

const patterns: { id: TestPattern; label: string }[] = [
  { id: 'off', label: 'Oprită (ecran negru)' },
  { id: 'panels', label: 'Cadre: conturul fiecărui panou' },
  { id: 'grid', label: 'Grilă: coordonate HDMI' },
  { id: 'white', label: 'Alb: caută module stinse' },
]
const fields: { key: keyof Rect; label: string }[] = [
  { key: 'x', label: 'X' }, { key: 'y', label: 'Y' }, { key: 'width', label: 'Lățime' }, { key: 'height', label: 'Înălțime' },
]

function fieldRange(key: keyof Rect) {
  return key === 'x' || key === 'y'
    ? { min: -rectLimits.position, max: rectLimits.position }
    : { min: rectLimits.minSize, max: rectLimits.maxSize }
}

export default function CalibrationScreen() {
  const router = useRouter()
  const { profile, error: profileError, update } = useTruckProfile()
  const { status, ready, pattern, setPattern, setMode, error } = useCalibration(profile)
  const [selected, setSelected] = useState<PanelId | 'all'>('all')
  const display = status?.display ?? null
  const modes = [...new Map((status?.modes ?? []).map((mode) => [formatSize(mode), mode])).values()]
  const problem = profile ? profileProblem(profile) : ''

  // Any change needs another look at the truck before it counts as confirmed.
  function change(next: Partial<TruckProfile>) {
    if (profile) update({ ...profile, confirmed: false, ...next })
  }
  function changePanel(id: PanelId, next: Partial<Rect>) {
    if (!profile) return
    const rect = { ...profile.panels[id], ...next }
    if (validRect(rect)) change({ panels: { ...profile.panels, [id]: rect } })
  }
  function shifted(axis: 'x' | 'y', step: number) {
    const { left, back, right } = profile!.panels
    return { left: { ...left, [axis]: left[axis] + step }, back: { ...back, [axis]: back[axis] + step }, right: { ...right, [axis]: right[axis] + step } }
  }

  return <Screen>
    <Text style={styles.title} accessibilityRole="header">Calibrare ecrane</Text>
    <Text style={styles.body}>Spune aplicației de unde citește fiecare panou imaginea HDMI. Setarea rămâne pe acest telefon și se folosește la pregătirea clipurilor din playlist.</Text>
    {!hdmiPlayer ? <Text style={styles.muted}>Calibrarea este disponibilă în aplicația Camioane instalată pe telefon. Nu este disponibilă în browser sau Expo Go.</Text> : null}
    {profileError ? <Text style={styles.error} accessibilityRole="alert">{profileError}</Text> : null}
    {hdmiPlayer && profile ? <>
      <View style={styles.section} accessibilityLiveRegion="polite">
        <Text style={styles.heading} accessibilityRole="header">Semnal HDMI</Text>
        <Text style={styles.body}>{display ? `Mod curent: ${formatSize(display)} px` : 'Niciun ecran extern conectat'}</Text>
        <Text style={styles.muted}>Calibrat pentru cadrul: {formatSize(profile.frame)} px</Text>
        {display && !sameSize(display, profile.frame) ? <>
          <Text style={styles.error} accessibilityRole="alert">Modul curent diferă de cadrul calibrat.</Text>
          <Button label={`Folosește cadrul ${formatSize(display)}`} onPress={() => change({ frame: { width: display.width, height: display.height } })} />
        </> : null}
        {modes.length && Platform.OS === 'ios' ? <View accessibilityRole="radiogroup" accessibilityLabel="Mod HDMI">
          <Text style={styles.muted}>Moduri oferite de ecran. Alege unul lat de cel puțin 2304 px, dacă există, ca să încapă tot canvasul.</Text>
          {modes.map((mode) => <RadioOption key={formatSize(mode)} label={`${formatSize(mode)} px`} accessibilityLabel={`Mod HDMI ${formatSize(mode)}`}
            checked={!!display && sameSize(mode, display)} disabled={!ready} onPress={() => setMode(mode.width, mode.height)} />)}
        </View> : null}
      </View>

      <View style={styles.section} accessibilityRole="radiogroup" accessibilityLabel="Imagine de test">
        <Text style={styles.heading} accessibilityRole="header">Imagine de test pe dubă</Text>
        {patterns.map(({ id, label }) => <RadioOption key={id} label={label} checked={pattern === id}
          disabled={!ready || (!display && id !== 'off')} onPress={() => setPattern(id)} />)}
        <Text style={styles.muted}>Corect la „Cadre”: numele panoului potrivit, bordura albă întreagă pe toate cele patru laturi, colțurile galbene vizibile, cercul rotund și nicio dungă magenta.</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">Poziția panourilor</Text>
        <View style={styles.row}>
          <Button label="1:1 din stânga-sus" onPress={() => change({ panels: exactPanels() })} />
          <Button label="Întins pe tot cadrul" onPress={() => change({ panels: stretchedPanels(profile.frame) })} />
        </View>
        <Text style={styles.muted}>Alege „Întins” doar dacă TB60 scalează imaginea pe tot canvasul.</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Panoul de mutat">
          <RadioOption label="Toate panourile" checked={selected === 'all'} disabled={false} onPress={() => setSelected('all')} />
          {panels.map(({ id, label, cm }) => <RadioOption key={id} checked={selected === id} disabled={false} onPress={() => setSelected(id)}
            label={`${label} · ${cm.width} × ${cm.height} cm · x ${profile.panels[id].x}, y ${profile.panels[id].y}, ${formatSize(profile.panels[id])} px`} />)}
        </View>
        {selected === 'all' ? (['x', 'y'] as const).map((axis) => <View key={axis} style={styles.group}>
          <Text style={styles.label}>{axis === 'x' ? 'Mută pe orizontală (px)' : 'Mută pe verticală (px)'}</Text>
          <PixelSteps label={`Toate ${axis.toUpperCase()}`} romanian disabled={!ready}
            allowed={(step) => Object.values(shifted(axis, step)).every(validRect)} onStep={(step) => change({ panels: shifted(axis, step) })} />
        </View>) : fields.map(({ key, label }) => <View key={`${selected}-${key}`} style={styles.group}>
          <NumericField label={`${label} (px)`} value={profile.panels[selected][key]} {...fieldRange(key)} integer romanian
            disabled={!ready} onApply={(value) => changePanel(selected, { [key]: value })} />
          <PixelSteps label={label} romanian disabled={!ready}
            allowed={(step) => validRect({ ...profile.panels[selected], [key]: profile.panels[selected][key] + step })}
            onStep={(step) => changePanel(selected, { [key]: profile.panels[selected][key] + step })} />
        </View>)}
        {problem ? <Text style={styles.error} accessibilityRole="alert">{problem}</Text> : <PanelLosses profile={profile} />}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">Confirmare</Text>
        <Text style={styles.body} accessibilityLiveRegion="polite">{profile.confirmed
          ? 'Confirmat pe dubă. Orice modificare cere o nouă confirmare.'
          : 'Neconfirmat. Pozițiile sunt o estimare până le verifici pe dubă.'}</Text>
        <Button label="Confirm: cadrele se văd corect pe dubă" variant="primary"
          disabled={profile.confirmed || !!problem || !display || !sameSize(display, profile.frame) || status?.pattern !== 'panels'}
          onPress={() => update({ ...profile, confirmed: true })} />
        {!profile.confirmed ? <Text style={styles.muted}>Butonul se activează cu HDMI conectat, cadrul curent folosit și „Cadre” afișat.</Text> : null}
      </View>
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
    </> : null}
    <Button label="Înapoi" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
  </Screen>
}

const styles = StyleSheet.create({
  title: { ...type.title, color: colors.text }, heading: { ...type.section, color: colors.text },
  body: { ...type.body, color: colors.text }, label: { ...type.label, color: colors.text },
  muted: { ...type.meta, color: colors.muted }, error: { ...type.body, color: colors.danger },
  section: { gap: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, group: { gap: 8 },
})
