import type { ReactNode } from 'react'
import { Platform, ScrollView, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, gutter, space } from '../lib/theme'

export default function Screen({ children, standalone = false }: { children: ReactNode; standalone?: boolean }) {
  const insets = useSafeAreaInsets()
  return <ScrollView contentInsetAdjustmentBehavior={standalone ? 'never' : 'automatic'} automaticallyAdjustKeyboardInsets
    keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
    style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: (standalone ? insets.top : 0) + space.md,
      paddingBottom: insets.bottom + space.xxl }]}>
    {children}
  </ScrollView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ground },
  content: { flexGrow: 1, width: '100%', maxWidth: 620, alignSelf: 'center', gap: space.lg, paddingHorizontal: gutter },
})
