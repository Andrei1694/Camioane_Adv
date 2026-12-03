import type { ReactNode } from 'react'
import { Modal, StyleSheet, Text, View } from 'react-native'
import { colors, space, type } from '../lib/theme'
import { useReduceMotion } from '../lib/useMotion'
import Button from './Button'
import Screen from './Screen'

export default function Sheet({ title, onClose, children, visible = true, onDismiss }: { title: string; onClose: () => void; children: ReactNode; visible?: boolean; onDismiss?: () => void }) {
  const reduced = useReduceMotion()
  return <Modal visible={visible} onDismiss={onDismiss} presentationStyle="pageSheet" allowSwipeDismissal animationType={reduced ? 'none' : 'slide'} onRequestClose={onClose}>
    <Screen standalone><View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Button label="Închide" variant="plain" onPress={onClose} />
    </View>{children}</Screen>
  </Modal>
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm, alignItems: 'center' },
  title: { ...type.section, color: colors.ink, flexShrink: 1 },
})
