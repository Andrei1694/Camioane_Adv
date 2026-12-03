import { useId } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { ClipPath, Defs, G, Rect } from 'react-native-svg'
import { colors, radius, space, type } from '../../lib/theme'
import { formatSize, panels } from './profile'
import type { PanelId, TruckProfile } from './profile'

export default function FrameMap({ profile, selected, onSelect }: {
  profile: TruckProfile; selected: PanelId | 'all'; onSelect: (id: PanelId) => void
}) {
  const clip = 'frame' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const { frame } = profile
  const strokeWidth = Math.max(frame.width, frame.height) / 140
  return <View style={styles.map}>
    <Svg width="100%" height={180} viewBox={`0 0 ${frame.width} ${frame.height}`} preserveAspectRatio="xMidYMid meet">
      <Rect width={frame.width} height={frame.height} fill="#071f1a" stroke={colors.lettering} strokeWidth={strokeWidth} />
      <Defs><ClipPath id={clip}><Rect width={frame.width} height={frame.height} /></ClipPath></Defs>
      <G clipPath={`url(#${clip})`}>{panels.map(({ id, label }) => <G key={id} onPress={() => onSelect(id)} accessibilityRole="button" accessibilityLabel={'Selectează ' + label}>
        <Rect {...profile.panels[id]} fill={colors.face[id]} stroke={id === selected ? colors.marker : colors.lettering}
          strokeWidth={id === selected ? strokeWidth * 2 : strokeWidth} />
      </G>)}</G>
    </Svg>
    <Text style={styles.legend}>Cadru HDMI · {formatSize(frame)} px</Text>
  </View>
}

const styles = StyleSheet.create({
  map: { padding: space.md, borderRadius: radius.control, backgroundColor: colors.sign, gap: space.sm },
  legend: { color: colors.lettering, ...type.meta, textAlign: 'center' },
})
