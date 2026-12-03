import { StatusBar } from 'expo-status-bar'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useReduceMotion } from '../lib/useMotion'
import { type } from '../lib/theme'
import type { TruckProfile } from '../features/truck-screen/profile'
import VanStrip from './VanStrip'

export default function DimOverlay({ wake, buffering, profile }: { wake: () => void; buffering: boolean; profile: TruckProfile }) {
  const reduced = useReduceMotion()
  return <Modal animationType={reduced ? 'none' : 'fade'} statusBarTranslucent navigationBarTranslucent onRequestClose={wake}>
    <StatusBar hidden />
    <Pressable style={styles.overlay} onLongPress={wake} delayLongPress={1000} accessibilityRole="button"
      accessibilityLabel="Ține apăsat o secundă pentru a afișa comenzile" accessibilityActions={[{ name: 'activate', label: 'Arată comenzile' }]}
      onAccessibilityAction={({ nativeEvent }) => { if (nativeEvent.actionName === 'activate') wake() }}>
      <View style={styles.strip}><VanStrip profile={profile} dark /></View>
      <Text style={styles.hint}>{buffering ? 'Se încarcă…' : 'Redare pe HDMI'}</Text>
      <Text style={styles.hint}>Ține apăsat o secundă pentru comenzi.</Text>
    </Pressable>
  </Modal>
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  strip: { width: '70%', maxWidth: 300, marginBottom: 8 }, hint: { ...type.meta, color: '#808c83', textAlign: 'center' },
})
