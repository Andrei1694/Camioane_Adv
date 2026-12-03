export const colors = {
  ground: '#f3f5ef', surface: '#fffffa', ink: '#152e27', inkMuted: '#485c53',
  separator: '#cad4c9', outline: '#85998d', tint: '#104b3d', onTint: '#ffffff',
  pressed: '#dce6db', tinted: '#e2ebe1', live: '#187752', ok: '#286747',
  warn: '#825700', fault: '#a42e24', warningGround: '#fff2cd',
  sign: '#104b3d', lettering: '#f4f4dc', marker: '#f3c956',
  face: { left: '#205945', back: '#176855', right: '#245752' },
} as const

export const type = {
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -1 },
  headline: { fontSize: 28, fontWeight: '700', letterSpacing: -0.75 },
  section: { fontSize: 22, fontWeight: '600', letterSpacing: -0.5 },
  body: { fontSize: 17 }, label: { fontSize: 17, fontWeight: '600' },
  input: { fontSize: 17 }, meta: { fontSize: 13 }, caption: { fontSize: 12 },
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32 } as const
export const radius = { control: 12, group: 16 } as const
export const gutter = space.xl
export const touchTarget = 44
