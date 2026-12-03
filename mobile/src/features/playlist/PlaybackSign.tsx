import { useEffect, useState } from 'react'
import { Animated, StyleSheet, Text, View } from 'react-native'
import { formatSize } from '../truck-screen/profile'
import type { Size, TruckProfile } from '../truck-screen/profile'
import VanStrip from '../../components/VanStrip'
import { colors, radius, space, type } from '../../lib/theme'

export default function PlaybackSign({ profile, display, clip, reduced }: {
  profile: TruckProfile; display: Size | null; clip?: string; reduced: boolean
}) {
  const [pulse] = useState(() => new Animated.Value(1))
  useEffect(() => {
    pulse.setValue(1)
    if (!clip || reduced) return
    const animation = Animated.sequence([Animated.timing(pulse, { toValue: 0.65, duration: 85, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 175, useNativeDriver: true })])
    animation.start()
    return () => animation.stop()
  }, [clip, reduced, pulse])
  return <View style={styles.sign}><View style={styles.keyline}>
    <View style={styles.line}><Text style={styles.label}>Semnal HDMI</Text>
      <Text style={styles.value}>{display ? formatSize(display) + ' px' : 'Deconectat'}</Text></View>
    <Animated.View style={{ opacity: pulse }}><VanStrip profile={profile} /></Animated.View>
    <View style={styles.line}><Text style={styles.value}>Cadru salvat</Text><Text style={styles.value}>{formatSize(profile.frame)} px</Text></View>
  </View></View>
}

const styles = StyleSheet.create({
  sign: { padding: 4, backgroundColor: colors.sign, borderRadius: radius.group },
  keyline: { borderWidth: 1, borderColor: colors.lettering, borderRadius: radius.control, padding: space.md, gap: space.md },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.xs },
  label: { ...type.label, color: colors.lettering }, value: { ...type.meta, color: colors.lettering, fontVariant: ['tabular-nums'] },
})
