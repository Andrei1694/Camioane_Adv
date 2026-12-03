import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, radius, space, type } from '../lib/theme'

export default function SegmentedControl<T extends string>({ label, options, value, onChange, disabled }: {
  label: string; options: ReadonlyArray<{ id: T; label: string; disabled?: boolean }>; value: T; onChange: (value: T) => void; disabled?: boolean
}) {
  return <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
    {options.map((option) => <Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={option.label}
      accessibilityState={{ checked: value === option.id, disabled: !!disabled || !!option.disabled }} disabled={disabled || option.disabled}
      onPress={() => onChange(option.id)} style={[styles.option, value === option.id && styles.selected]}>
      <Text style={[styles.text, (disabled || option.disabled) && styles.inactive]}>{option.label}</Text></Pressable>)}
  </View>
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, padding: 3, backgroundColor: colors.pressed, borderRadius: radius.control },
  option: { flexGrow: 1, minWidth: 50, minHeight: 44, padding: space.sm, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  selected: { backgroundColor: colors.surface }, text: { ...type.label, fontSize: 15, color: colors.ink }, inactive: { color: colors.inkMuted },
})
