import { StyleSheet, Switch, Text, View } from 'react-native'
import type { HdmiPlacement, HdmiStatus } from '../../../modules/hdmi-player'
import Button from '../../components/Button'
import NumericField from '../../components/NumericField'
import PixelSteps from '../../components/PixelSteps'
import { colors, type } from '../../lib/theme'
import { defaultPlacement, formatScale } from './placement'

interface Props {
  status: HdmiStatus
  placement: HdmiPlacement
  disabled: boolean
  patternDisabled: boolean
  error: string
  onChange: (placement: HdmiPlacement) => void
  onPattern: (enabled: boolean) => void
}

export default function PlacementControls({ status, placement, disabled, patternDisabled, error, onChange, onPattern }: Props) {
  const { display, video } = status
  const modes = [...new Set(status.modes.map((mode) => `${mode.width} × ${mode.height}`))]
  const widthScale = display && video ? display.width / video.width : 0
  const heightScale = display && video ? display.height / video.height : 0
  const truckModeTooSmall = video?.width === 2304 && video.height === 512 && display
    && (display.width < 2304 || display.height < 512)
  // Use acknowledged native placement so a failed adjustment cannot misreport cropping.
  const applied = status.placement
  const width = video ? Math.round(video.width * applied.scale) : 0
  const height = video ? Math.round(video.height * applied.scale) : 0
  const clipped = display && video ? [
    { edge: 'on the right', pixels: Math.min(width, Math.max(0, applied.x + width - display.width)) },
    { edge: 'at the bottom', pixels: Math.min(height, Math.max(0, applied.y + height - display.height)) },
    { edge: 'on the left', pixels: Math.min(width, Math.max(0, -applied.x)) },
    { edge: 'at the top', pixels: Math.min(height, Math.max(0, -applied.y)) },
  ].filter((edge) => edge.pixels > 0) : []

  return <View style={styles.section}>
    <Text style={styles.heading} accessibilityRole="header">HDMI placement</Text>
    <Text style={styles.body}>HDMI mode: {display ? `${display.width} × ${display.height} px` : 'No display connected'}</Text>
    <Text style={styles.muted}>Offered modes: {modes.length ? modes.map((mode) => mode === '2304 × 512' ? `${mode} (truck canvas)` : mode).join(', ') : 'Unavailable until connected'}</Text>
    <Text style={styles.body}>Video: {video ? `${video.width} × ${video.height} px` : 'Waiting for video size'}</Text>
    <Text style={styles.muted}>Saved on this phone for the test and playlist. 100% places one video pixel on one HDMI pixel. The frame crops anything outside its edges.</Text>
    {(['x', 'y'] as const).map((axis) => <View key={axis} style={styles.group}>
      <NumericField label={`${axis.toUpperCase()} offset (px)`} value={placement[axis]} min={-4096} max={4096} integer disabled={disabled}
        onApply={(value) => onChange({ ...placement, [axis]: value })} />
      <PixelSteps label={axis.toUpperCase()} disabled={disabled}
        allowed={(step) => Math.abs(placement[axis] + step) <= 4096}
        onStep={(step) => onChange({ ...placement, [axis]: placement[axis] + step })} />
    </View>)}
    <NumericField label="Scale (%)" value={placement.scale * 100} min={10} max={400} disabled={disabled}
      onApply={(value) => onChange({ ...placement, scale: value / 100 })} />
    <View style={styles.row}>
      <Button label="100%" disabled={disabled} onPress={() => onChange({ ...placement, scale: 1 })} />
      <Button label="Fit width" disabled={disabled || widthScale < 0.1 || widthScale > 4}
        onPress={() => onChange({ ...placement, scale: widthScale })} />
      <Button label="Fit height" disabled={disabled || heightScale < 0.1 || heightScale > 4}
        onPress={() => onChange({ ...placement, scale: heightScale })} />
    </View>
    <Text style={styles.muted}>Scale: {formatScale(placement.scale)} · Allowed: 10–400%. Fit uses the HDMI frame size and keeps X/Y. Fit needs a known video and display size within this range.</Text>
    <Button label="Reset to 1:1 at 0,0" disabled={disabled} onPress={() => onChange({ ...defaultPlacement })} />
    <View style={styles.toggle}>
      <Text style={[styles.label, styles.toggleLabel]}>Calibration grid</Text>
      <Switch accessibilityLabel="Calibration grid" value={status.pattern !== 'off'} disabled={patternDisabled} onValueChange={onPattern} />
    </View>
    <Text style={styles.muted}>The grid replaces the video with fixed HDMI coordinates. Read the labels at each panel’s corners, then turn it off to check your video adjustments. Stop also clears the grid.</Text>
    {clipped.length ? <Text style={styles.error} accessibilityLiveRegion="polite">
      {clipped.map((edge) => `${edge.pixels} px cut off ${edge.edge}`).join(' / ')}. {truckModeTooSmall
        ? 'A 2304 × 512 HDMI mode is needed to show the full truck canvas at 1:1.'
        : 'Adjust X/Y or scale to bring the video inside the HDMI frame.'}
    </Text> : null}
    {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
  </View>
}

const styles = StyleSheet.create({
  section: { gap: 12, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.border },
  heading: { ...type.section, color: colors.text }, body: { ...type.body, color: colors.text },
  muted: { ...type.meta, color: colors.muted }, label: { ...type.label, color: colors.text },
  error: { ...type.body, color: colors.danger }, group: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  toggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleLabel: { flex: 1 },
})
