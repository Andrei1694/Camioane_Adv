import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native'
import Icon from './Icon'
import type { IconName } from './Icon'
import { colors, radius, space, touchTarget, type } from '../lib/theme'

interface ButtonProps {
  label: string
  onPress: () => void
  variant?: 'filled' | 'tinted' | 'plain' | 'destructive'
  icon?: IconName
  pending?: boolean
  disabled?: boolean
}

export default function Button({ label, onPress, variant = 'tinted', icon, pending, disabled }: ButtonProps) {
  const inactive = !!(disabled || pending)
  const color = inactive ? colors.inkMuted : variant === 'filled' ? colors.onTint : variant === 'destructive' ? colors.fault : colors.tint
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: inactive, busy: !!pending }}
    disabled={inactive} onPress={onPress} style={({ pressed }) => [styles.base, styles[variant], inactive && styles.inactive, pressed && styles.pressed]}>
    {pending ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} color={color} size={18} /> : null}
    <Text style={[styles.label, { color }]}>{label}</Text>
  </Pressable>
}

const styles = StyleSheet.create({
  base: { minHeight: touchTarget, minWidth: touchTarget, paddingVertical: 10, paddingHorizontal: space.md, borderRadius: radius.control,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.sm },
  label: { ...type.label, textAlign: 'center', flexShrink: 1 },
  filled: { backgroundColor: colors.tint }, tinted: { backgroundColor: colors.tinted },
  plain: {}, destructive: { backgroundColor: colors.surface }, inactive: { backgroundColor: colors.pressed }, pressed: { opacity: 0.72 },
})
