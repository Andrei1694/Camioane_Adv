import { StyleSheet, Text, View } from 'react-native'
import { colors, space, type } from '../lib/theme'
import Icon from './Icon'

export default function Notice({ message, fault }: { message: string; fault?: boolean }) {
  const color = fault ? colors.fault : colors.warn
  return <View accessibilityRole="alert" style={styles.row}><Icon name="exclamationmark.triangle" color={color} size={18} />
    <Text style={[styles.text, { color }]}>{message}</Text></View>
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }, text: { ...type.body, flex: 1 },
})
