import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Icon from './Icon'
import type { IconName } from './Icon'
import { colors, radius, space, type } from '../lib/theme'

export function ListSection({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return <View style={styles.section}>
    {title ? <View style={styles.heading}><Text accessibilityRole="header" style={styles.title}>{title}</Text>{action}</View> : null}
    <View style={styles.group}>{children}</View>
  </View>
}

export function ListRow({ label, detail, icon, leading, onPress, disabled, current, destructive }: {
  label: string; detail?: string; icon?: IconName; leading?: string; onPress?: () => void
  disabled?: boolean; current?: boolean; destructive?: boolean
}) {
  const content = <>
    {icon ? <Icon name={icon} /> : null}
    {leading ? <Text style={styles.number}>{leading}</Text> : null}
    <View style={styles.copy}><Text style={[styles.label, destructive && styles.destructive]}>{label}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}</View>
    {onPress ? <Icon name={current ? 'waveform' : 'chevron.right'} size={16} color={colors.inkMuted} /> : null}
  </>
  if (!onPress) return <View style={styles.row}>{content}</View>
  return <Pressable accessibilityRole="button" accessibilityLabel={[label, detail].filter(Boolean).join(', ')} accessibilityState={{ disabled, selected: current }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.row, current && styles.current, pressed && styles.current, disabled && styles.disabled]}>{content}</Pressable>
}

const styles = StyleSheet.create({
  section: { gap: space.sm }, heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.xs },
  title: { ...type.section, color: colors.ink }, group: { backgroundColor: colors.surface, borderRadius: radius.group, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.lg, paddingVertical: space.md,
    borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
  number: { ...type.meta, color: colors.inkMuted, fontVariant: ['tabular-nums'] }, copy: { flex: 1, gap: space.xs },
  label: { ...type.label, color: colors.ink }, detail: { ...type.meta, color: colors.inkMuted }, current: { backgroundColor: colors.tinted },
  destructive: { color: colors.fault }, disabled: { opacity: 0.65 },
})
