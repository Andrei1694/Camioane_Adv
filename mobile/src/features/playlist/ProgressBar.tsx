import { StyleSheet, Text, View } from 'react-native'
import { colors, space, type } from '../../lib/theme'
import Button from '../../components/Button'

export default function ProgressBar({ label, fraction, onCancel }: { label: string; fraction: number; onCancel: () => void }) {
  const percent = Math.min(100, Math.max(0, Math.round(fraction * 100)))
  return <View style={styles.group} accessibilityLiveRegion="polite">
    <Text style={styles.label}>{label} · {percent}%</Text>
    <View accessibilityRole="progressbar" accessibilityLabel="Progresul operației" accessibilityValue={{ min: 0, max: 100, now: percent }} style={styles.track}>
      <View style={[styles.fill, { width: `${percent}%` }]} /></View>
    <Button label="Anulează" variant="plain" onPress={onCancel} /></View>
}
const styles = StyleSheet.create({
  group: { gap: space.sm }, label: { ...type.body, color: colors.ink }, track: { height: 6, backgroundColor: colors.separator, borderRadius: 3 },
  fill: { height: '100%', backgroundColor: colors.tint, borderRadius: 3 },
})
