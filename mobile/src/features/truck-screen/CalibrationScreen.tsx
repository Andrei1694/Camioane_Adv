import { useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import type { TestPattern } from '../../../modules/hdmi-player'
import FrameMap from './FrameMap'
import VanStrip from '../../components/VanStrip'
import Notice from '../../components/Notice'
import SegmentedControl from '../../components/SegmentedControl'
import { ListSection, ListRow } from '../../components/ListSection'
import { selectionFeedback, useReduceMotion } from '../../lib/useMotion'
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
  { id: 'off', label: 'Oprită' },
  { id: 'panels', label: 'Cadre' },
  { id: 'grid', label: 'Grilă' },
  { id: 'white', label: 'Alb' },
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
  const reduced = useReduceMotion()
  const { profile, error: profileError, update } = useTruckProfile()
  const { status, ready, pattern, setPattern, setMode, error } = useCalibration(profile)
  const [selected, setSelected] = useState<PanelId | 'all'>('left')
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
    {!hdmiPlayer ? <Text style={styles.muted}>Calibrarea este disponibilă în aplicația Camioane instalată pe telefon. Nu este disponibilă în browser sau Expo Go.</Text> : null}
    {profileError ? <Text style={styles.error} accessibilityRole="alert">{profileError}</Text> : null}
    {hdmiPlayer && profile ? <>
      <View style={styles.section}>
        <ListSection title="Semnal HDMI">
          <ListRow label="Mod curent" detail={display ? formatSize(display) + ' px' : 'Niciun ecran extern conectat'} />
          <ListRow label="Cadru salvat" detail={formatSize(profile.frame) + ' px'} />
        </ListSection>
        {display && !sameSize(display, profile.frame) ? <>
          <Notice message="Modul HDMI curent diferă de cadrul salvat." />
          <Button label={`Folosește cadrul ${formatSize(display)}`} onPress={() => change({ frame: { width: display.width, height: display.height } })} />
        </> : null}
        {modes.length && Platform.OS === 'ios' ? <View accessibilityRole="radiogroup" accessibilityLabel="Mod HDMI">
          <Text style={styles.muted}>Moduri oferite de ecran. Alege unul lat de cel puțin 2304 px, dacă există, ca să încapă tot canvasul.</Text>
          {modes.map((mode) => <RadioOption key={formatSize(mode)} label={`${formatSize(mode)} px`} accessibilityLabel={`Mod HDMI ${formatSize(mode)}`}
            checked={!!display && sameSize(mode, display)} disabled={!ready} onPress={() => setMode(mode.width, mode.height)} />)}
        </View> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">Imagine de test</Text>
        <SegmentedControl label="Imagine de test" options={patterns.map((option) => ({ ...option, disabled: !display && option.id !== 'off' }))}
          value={pattern} onChange={setPattern} disabled={!ready} />
        <Text style={styles.muted}>Corect la „Cadre”: numele panoului potrivit, bordura albă întreagă pe toate cele patru laturi, colțurile galbene vizibile, cercul rotund și nicio dungă magenta.</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">Poziția panourilor</Text>
        <View style={styles.strip}><VanStrip profile={profile} selected={selected === 'all' ? undefined : selected} /></View>
        <FrameMap profile={profile} selected={selected} onSelect={setSelected} />
        <View style={styles.row}>
          <Button label="1:1 din stânga-sus" onPress={() => change({ panels: exactPanels() })} />
          <Button label="Întins pe tot cadrul" onPress={() => change({ panels: stretchedPanels(profile.frame) })} />
        </View>
        <Text style={styles.muted}>Alege „Întins” doar dacă TB60 scalează imaginea pe tot canvasul.</Text>
        <SegmentedControl<PanelId | 'all'> label="Panoul de mutat" value={selected} onChange={setSelected}
          options={[...panels, { id: 'all', label: 'Toate' }]} />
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
        <Button label="Confirm: cadrele se văd corect pe dubă" variant="filled"
          disabled={profile.confirmed || !!problem || !display || !sameSize(display, profile.frame) || status?.pattern !== 'panels'}
          onPress={() => { selectionFeedback(reduced); update({ ...profile, confirmed: true }) }} />
        {!profile.confirmed ? <Text style={styles.muted}>{!display ? 'Conectează un ecran prin HDMI.' :
          !sameSize(display, profile.frame) ? 'Folosește cadrul HDMI curent.' : problem || (status?.pattern !== 'panels' ?
            'Alege Cadre și verifică toate cele trei fețe ale dubei.' : 'Confirmă după ce ai verificat cele trei fețe pe dubă.')}</Text> : null}
      </View>
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
    </> : null}
  </Screen>
}

const styles = StyleSheet.create({
  title: { ...type.title, color: colors.ink }, heading: { ...type.section, color: colors.ink },
  body: { ...type.body, color: colors.ink }, label: { ...type.label, color: colors.ink },
  muted: { ...type.meta, color: colors.inkMuted }, error: { ...type.body, color: colors.fault },
  section: { gap: 12, paddingBottom: 8 }, strip: { backgroundColor: colors.sign, padding: 16, borderRadius: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, group: { gap: 8 },
})
