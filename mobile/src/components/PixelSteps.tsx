import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, radius, type } from '../lib/theme'

const steps = [-64, -8, -1, 1, 8, 64]

interface PixelStepsProps {
  /** Names the value in each button's accessibility label, for example "X". */
  label: string
  disabled: boolean
  romanian?: boolean
  /** Whether a step keeps the value in range. */
  allowed: (step: number) => boolean
  onStep: (step: number) => void
}

export default function PixelSteps({ label, disabled, romanian = false, allowed, onStep }: PixelStepsProps) {
  return <View style={styles.steps}>
    {steps.map((step) => {
      const inactive = disabled || !allowed(step)
      const unit = romanian ? 'pixeli' : 'pixels'
      return <Pressable key={step} accessibilityRole="button"
        accessibilityLabel={`${label} ${step > 0 ? 'plus' : 'minus'} ${Math.abs(step)} ${unit}`}
        accessibilityState={{ disabled: inactive }} disabled={inactive} onPress={() => onStep(step)}
        style={({ pressed }) => [styles.step, pressed && styles.pressed, inactive && styles.disabled]}>
        <Text style={styles.label}>{step > 0 ? '+' : '−'}{Math.abs(step)}</Text>
      </Pressable>
    })}
  </View>
}

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.text },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  step: { minWidth: 44, minHeight: 44, flexGrow: 1, paddingHorizontal: 6, paddingVertical: 8,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radius.control },
  pressed: { backgroundColor: colors.hover }, disabled: { opacity: 0.4 },
})
