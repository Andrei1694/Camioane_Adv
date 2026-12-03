import Svg, { Path, Rect } from 'react-native-svg'

// Vector artwork from assets/mark/mark.svg. The bevel and the triangular cab marker survive small sizes.
export default function Mark({ size = 96 }: { size?: number }) {
  return <Svg width={size} height={size * 0.6} viewBox="14 34 100 60" aria-hidden>
    <Rect x={14} y={34} width={100} height={60} rx={8} fill="#104b3d" />
    <Rect x={18} y={38} width={92} height={52} rx={5} fill="none" stroke="#f4f4dc" strokeWidth={2} />
    <Path d="M25 51h78v23H25z M60 51v23 M77 51v23" stroke="#f4f4dc" strokeWidth={3} fill="none" />
    <Path d="m25 79 9 3-9 3z" fill="#f3c956" />
  </Svg>
}
