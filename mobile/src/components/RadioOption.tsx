import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, touchTarget, type } from '../lib/theme'

interface RadioOptionProps {
  label: string
  /** Read instead of the label when the label alone lacks context. */
  accessibilityLabel?: string
  checked: boolean
  disabled: boolean
  onPress: () => void
}

export default function RadioOption({ label, accessibilityLabel = label, checked, disabled, onPress }: RadioOptionProps) {
  return <Pressable disabled={disabled} accessibilityRole="radio" aria-checked={checked} aria-disabled={disabled}
    accessibilityLabel={accessibilityLabel} accessibilityState={{ checked, disabled }}
    onPress={onPress} style={[styles.option, disabled && styles.disabled]}>
    <View style={[styles.radio, checked && styles.checked]} />
    <Text style={styles.label}>{label}</Text>
  </Pressable>
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: touchTarget },
  label: { ...type.body, color: colors.text, flexShrink: 1 },
  disabled: { opacity: 0.5 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: colors.controlBorder },
  checked: { borderWidth: 6, borderColor: colors.primary },
})
