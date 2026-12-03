import { SymbolView } from 'expo-symbols'
import type { SFSymbol } from 'expo-symbols'
import { Platform, Text, useWindowDimensions } from 'react-native'
import { colors } from '../lib/theme'

const glyphs = {
  'person.crop.circle': '◎', 'play.fill': '▶', 'pause.fill': 'Ⅱ', 'stop.fill': '■',
  'backward.end.fill': '◀', 'forward.end.fill': '▶', 'moon.fill': '☾', 'chevron.right': '›',
  'exclamationmark.triangle': '⚠︎', 'checkmark': '✓', 'plus': '+', 'rectangle.split.3x1': '▤',
  'waveform': '≋', 'xmark': '×', 'arrow.up': '↑', 'arrow.down': '↓', 'arrow.right': '→',
  'rectangle.on.rectangle': '▣', 'photo': '▧', 'folder': '▱', 'trash': '−', 'film': '▦',
} satisfies Partial<Record<SFSymbol, string>>

export type IconName = keyof typeof glyphs

export default function Icon({ name, color = colors.tint, size = 22, fixedSize = false }: { name: IconName; color?: string; size?: number; fixedSize?: boolean }) {
  const { fontScale } = useWindowDimensions()
  const pointSize = fixedSize ? size : size * fontScale
  if (Platform.OS === 'ios') return <SymbolView aria-hidden name={name} size={pointSize} tintColor={color}
    weight="semibold" style={{ width: pointSize, height: pointSize }} />
  return <Text aria-hidden allowFontScaling={!fixedSize} style={{ color, fontSize: size, fontWeight: '600' }}>{glyphs[name]}</Text>
}
