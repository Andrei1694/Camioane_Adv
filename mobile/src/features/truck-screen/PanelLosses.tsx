import { StyleSheet, Text, View } from 'react-native'
import { colors, type } from '../../lib/theme'
import { formatSize, lostPanels } from './profile'
import type { TruckProfile } from './profile'

/** Says which LEDs the HDMI frame can't reach, so a dark strip is never a surprise on the truck. */
export default function PanelLosses({ profile }: { profile: TruckProfile }) {
  const losses = lostPanels(profile)
  if (!losses.length) return <Text style={styles.muted}>Toate panourile încap în cadrul HDMI.</Text>
  return <View style={styles.group} accessibilityLiveRegion="polite">
    {losses.map(({ label, pixels, cm }) => <Text key={label} style={styles.error}>
      {label}: {[
        pixels.width ? `${pixels.width} px (${cm.width} cm) din lățime` : '',
        pixels.height ? `${pixels.height} px (${cm.height} cm) din înălțime` : '',
      ].filter(Boolean).join(' și ')} nu primesc semnal și rămân stinse. Clipul este încadrat în partea vizibilă.
    </Text>)}
    <Text style={styles.muted}>Cadrul HDMI are {formatSize(profile.frame)} px.</Text>
  </View>
}

const styles = StyleSheet.create({
  group: { gap: 4 }, muted: { ...type.meta, color: colors.inkMuted }, error: { ...type.body, color: colors.fault },
})
