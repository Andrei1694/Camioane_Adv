import { useRef, useState } from 'react'
import type { Ref } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import type { TextInputInstance, TextInputProps } from 'react-native'
import { useMutation } from '@tanstack/react-query'
import Mark from '../components/Mark'
import Button from '../components/Button'
import Screen from '../components/Screen'
import { signIn, signInOffline, useSession } from '../auth/session'
import { api, errorMessage } from '../lib/api'
import { colors, radius, touchTarget, type } from '../lib/theme'
import { getEmailError, getPasswordError, normalizeEmail } from '../lib/user'

export default function SignInScreen() {
  const [email, setEmail] = useState(__DEV__ ? 'admin' : '')
  const [password, setPassword] = useState(__DEV__ ? 'admin' : '')
  const [errors, setErrors] = useState<{ email?: string, password?: string }>({})
  const [failure, setFailure] = useState('')
  const emailInput = useRef<TextInputInstance>(null)
  const passwordInput = useRef<TextInputInstance>(null)
  const message = useSession((state) => state.message)
  const notice = useSession((state) => state.notice)
  const login = useMutation({ mutationFn: api.login })

  async function submit() {
    if (login.isPending) return
    const normalized = normalizeEmail(email)
    if (signInOffline(normalized, password)) {
      setPassword('')
      return
    }
    const next = { email: getEmailError(normalized), password: getPasswordError(password) }
    setErrors(next)
    setFailure('')
    if (next.email) { emailInput.current?.focus(); return }
    if (next.password) { passwordInput.current?.focus(); return }
    try {
      const result = await login.mutateAsync({ email: normalized, password })
      setPassword('')
      signIn(result)
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      login.reset()
    }
  }

  return (
    <Screen standalone>
      <View style={styles.heading}>
        <Mark />
        <Text style={styles.title} accessibilityRole="header">Autentificare</Text>
        <Text style={styles.description}>
          {__DEV__
            ? 'Intră cu propriul cont sau folosește admin / admin pentru previzualizarea locală.'
            : 'Folosește contul primit de la administrator.'}
        </Text>
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {message ? <Text style={styles.message} accessibilityLiveRegion="polite">{message}</Text> : null}
      <Field
        ref={emailInput}
        label={__DEV__ ? 'E-mail sau utilizator local' : 'E-mail'}
        error={errors.email}
        value={email}
        editable={!login.isPending}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordInput.current?.focus()}
        onChangeText={(text) => { setEmail(text); setErrors((old) => ({ ...old, email: undefined })) }}
      />
      <Field
        ref={passwordInput}
        label="Parolă"
        error={errors.password}
        value={password}
        editable={!login.isPending}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        onChangeText={(text) => { setPassword(text); setErrors((old) => ({ ...old, password: undefined })) }}
      />
      {failure ? <Text style={styles.failure} accessibilityRole="alert" accessibilityLiveRegion="assertive">{failure}</Text> : null}
      <Button variant="filled" label={login.isPending ? 'Se verifică…' : 'Intră în cont'} pending={login.isPending} onPress={() => void submit()} />
    </Screen>
  )
}

interface FieldProps extends TextInputProps {
  label: string
  error?: string
  ref?: Ref<TextInputInstance>
}

function Field({ label, error, ref, editable = true, secureTextEntry, onFocus, onBlur, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, focused && styles.inputFocused, error ? styles.inputInvalid : null, !editable && styles.inputDisabled]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error}
          editable={editable}
          secureTextEntry={secureTextEntry && !passwordVisible}
          style={styles.input}
          onFocus={(event) => { setFocused(true); onFocus?.(event) }}
          onBlur={(event) => { setFocused(false); onBlur?.(event) }}
          {...input}
        />
        {secureTextEntry && (
          <Button variant="plain" label={passwordVisible ? 'Ascunde parola' : 'Arată parola'}
            onPress={() => setPasswordVisible((visible) => !visible)} />
        )}
      </View>
      {error ? <Text style={styles.fieldError} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  heading: {
    gap: 16,
    marginVertical: 24,
  },
  title: {
    ...type.title,
    color: colors.ink,
  },
  description: {
    ...type.body,
    color: colors.inkMuted,
  },
  notice: {
    ...type.body,
    padding: 12,
    borderRadius: radius.control,
    color: colors.ink,
    backgroundColor: colors.tinted,
  },
  message: {
    ...type.body,
    color: colors.ink,
  },
  field: {
    gap: 8,
  },
  label: {
    ...type.label,
    color: colors.ink,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  input: {
    ...type.input,
    flex: 1,
    minWidth: 0,
    minHeight: touchTarget,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.tint,
  },
  inputInvalid: {
    borderColor: colors.fault,
  },
  inputDisabled: {
    backgroundColor: colors.pressed,
  },
  fieldError: {
    ...type.meta,
    color: colors.fault,
  },
  failure: {
    ...type.body,
    color: colors.fault,
  },
})
