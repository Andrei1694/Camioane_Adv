import { useId } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, G, Line, Path, Pattern, Rect } from 'react-native-svg'
import { colors, space, type } from '../lib/theme'
import { lostPanels, panels, visibleRect } from '../features/truck-screen/profile'
import type { PanelFits, PanelId, TruckProfile } from '../features/truck-screen/profile'

interface VanStripProps {
  profile: TruckProfile
  selected?: PanelId
  fits?: PanelFits
  dark?: boolean
}

export default function VanStrip({ profile, selected, fits, dark }: VanStripProps) {
  const { fontScale } = useWindowDimensions()
  const inside = fontScale <= 1.15 && !fits && lostPanels(profile).length === 0
  const stacked = fontScale > 1.3
  const patternId = useId().replace(/[^a-zA-Z0-9]/g, '') + 'loss'
  const total = panels.reduce((sum, panel) => sum + panel.cm.width, 0)
  const stroke = dark ? '#42534a' : colors.lettering

  return <View style={styles.group}>
    <View><Svg viewBox={`-2 -2 ${total + 4} 204`} width="100%" style={{ aspectRatio: (total + 4) / 204 }} accessible={false}>
      <Defs><Pattern id={patternId} width={18} height={18} patternUnits="userSpaceOnUse">
        <Path d="M-5 5L5 -5M0 18L18 0M13 23L23 13" stroke={colors.marker} strokeWidth={4} />
      </Pattern></Defs>
      {panels.map(({ id, cm }, index) => {
        const rect = profile.panels[id]
        const visible = visibleRect(rect, profile.frame)
        const x = panels.slice(0, index).reduce((sum, panel) => sum + panel.cm.width, 0)
        const visibleX = visible ? x + (visible.x - rect.x) * cm.width / rect.width : x
        const visibleY = visible ? (visible.y - rect.y) * cm.height / rect.height : 0
        return <G key={id}>
          <Rect x={x} width={cm.width} height={cm.height} fill={dark ? '#09110e' : colors.face[id]} />
          {!dark ? <Rect x={x} width={cm.width} height={cm.height} fill={`url(#${patternId})`} /> : null}
          {visible && !dark ? <Rect x={visibleX} y={visibleY} width={visible.width * cm.width / rect.width}
            height={visible.height * cm.height / rect.height} fill={colors.face[id]} /> : null}
          <Rect x={x} width={cm.width} height={cm.height} stroke={selected === id ? colors.marker : stroke} fill="none"
            strokeWidth={selected === id ? 7 : 3} strokeDasharray={profile.confirmed || dark ? undefined : '15 5'} />
          {fits ? <Rect x={x + 12} y={fits[id] === 'contain' ? 45 : 12} width={cm.width - 24}
            height={fits[id] === 'contain' ? 110 : cm.height - 24} fill="none" stroke={stroke} strokeWidth={4} /> : null}
        </G>
      })}
    </Svg>
    {!dark ? <View style={[stacked ? styles.stackedLegend : styles.legend, inside && styles.insetLegend]}>{panels.map(({ id, label, cm }) => {
      const area = visibleRect(profile.panels[id], profile.frame)
      const cut = !area || area.width !== profile.panels[id].width || area.height !== profile.panels[id].height
      const state = cut ? 'parțial sau complet în afara cadrului' : profile.confirmed ? 'calibrare confirmată' : 'calibrare neconfirmată'
      return <View key={id} accessible accessibilityLabel={`${label}, ${cm.width} cm, ${state}`} style={stacked ? styles.legendRow : [styles.faceLabel, { flex: cm.width }]}>
        <Text style={styles.face}>{label}</Text><Text style={styles.measure}>{cm.width} cm</Text>
      </View>
    })}</View> : null}</View>
    {!dark ? <>
      <View style={styles.cab}><Svg width={11} height={10} viewBox="0 0 11 10" accessible={false}>
        <Path d="M0 0l11 5-11 5z" fill={colors.marker} /></Svg><Text style={styles.measure}>Dinspre cabină</Text>
        <Svg height={10} width={40} accessible={false}><Line x1={0} x2={40} y1={5} y2={5} stroke={stroke} /></Svg></View>
    </> : null}
  </View>
}

const styles = StyleSheet.create({
  group: { gap: space.xs }, legend: { flexDirection: 'row' },
  stackedLegend: { gap: space.xs, paddingTop: space.sm },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: space.xs },
  insetLegend: { ...StyleSheet.absoluteFill, alignItems: 'center' }, faceLabel: { paddingLeft: 6 }, face: { ...type.label, fontSize: 15, color: colors.lettering },
  measure: { ...type.meta, color: colors.lettering }, cab: { marginTop: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm },
})
