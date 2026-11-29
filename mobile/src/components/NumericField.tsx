import { useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { colors, radius, type } from '../lib/theme'

interface NumericFieldProps {
  label: string
  value: number
  min: number
  max: number
  integer?: boolean
  disabled: boolean
  romanian?: boolean
  onApply: (value: number) => void
}

function rangeError({ min, max, integer, romanian }: Pick<NumericFieldProps, 'min' | 'max' | 'integer' | 'romanian'>) {
  if (romanian) return `Introdu un număr${integer ? ' întreg' : ''} între ${min} și ${max}.`
  return `Enter ${integer ? 'a whole number' : 'a number'} from ${min} to ${max}.`
}

/** A number applied on Done or Apply, so half-typed values never reach the display. */
export default function NumericField({ label, value, min, max, integer = false, disabled, romanian = false, onApply }: NumericFieldProps) {
  const [text, setText] = useState(String(Number(value.toFixed(6))))
  const [previousValue, setPreviousValue] = useState(value)
  const [error, setError] = useState('')
  const [focused, setFocused] = useState(false)
  if (previousValue !== value) {
    setPreviousValue(value)
    setText(String(Number(value.toFixed(6))))
    setError('')
  }

  function apply() {
    const next = text.trim() ? Number(text.replace(',', '.')) : NaN
    if (!Number.isFinite(next) || next < min || next > max || (integer && !Number.isInteger(next))) {
      setError(rangeError({ min, max, integer, romanian }))
      return
    }
    setError('')
    onApply(next)
  }

  return <View style={styles.group}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.row}>
      <TextInput accessibilityLabel={label} value={text} editable={!disabled}
        keyboardType={integer ? (Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default') : 'decimal-pad'}
        onChangeText={setText} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onSubmitEditing={apply} returnKeyType="done" selectTextOnFocus
        style={[styles.input, focused && styles.focused, !!error && styles.invalid, disabled && styles.disabled]} />
      <Pressable accessibilityRole="button" accessibilityLabel={`${romanian ? 'Aplică' : 'Apply'} ${label}`}
        accessibilityState={{ disabled }} disabled={disabled}
        onPress={apply} style={({ pressed }) => [styles.apply, pressed && styles.pressed, disabled && styles.disabled]}>
        <Text style={styles.label}>{romanian ? 'Aplică' : 'Apply'}</Text>
      </Pressable>
    </View>
    {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
  </View>
}

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.text }, error: { ...type.body, color: colors.danger }, group: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  apply: { minWidth: 44, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center',
    borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radius.control },
  input: { ...type.input, color: colors.text, flex: 1, minWidth: 100, minHeight: 44, paddingHorizontal: 12,
    borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radius.control },
  focused: { borderColor: colors.focus }, invalid: { borderColor: colors.danger },
  pressed: { backgroundColor: colors.hover }, disabled: { opacity: 0.4 },
})
