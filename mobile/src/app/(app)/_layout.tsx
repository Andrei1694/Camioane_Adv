import AppNavigator from '../../auth/AppNavigator'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import Button from '../../components/Button'
import Screen from '../../components/Screen'
import { UserContext } from '../../auth/currentUser'
import { useSession } from '../../auth/session'
import { api, errorMessage, logout } from '../../lib/api'
import { colors, type } from '../../lib/theme'
import { appRoles, roleLabels } from '../../lib/user'
import type { User } from '../../lib/user'

const previewUser: User = {
  id: 'local-preview', email: 'admin', role: 'OPERATOR', displayName: 'Previzualizare operator',
  phone: null, status: 'ACTIVE', createdAt: new Date().toISOString(), lastLoginAt: null,
}

// Mirrors admin/src/auth/Authenticated.tsx: every session is checked with GET /users/me
// before any signed-in screen renders, and again whenever the app returns to the foreground.
function VerifiedApp({ revision }: { revision: number }) {
  const expired = useSession((state) => state.expired)
  const current = useQuery({
    queryKey: ['me', revision],
    queryFn: ({ signal }) => api.me(signal),
    enabled: !expired,
  })

  if (current.isPending || (!current.isFetchedAfterMount && !current.isError)) {
    return (
      <View style={styles.centered} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.tint} />
        <Text style={styles.body}>Se verifică sesiunea…</Text>
      </View>
    )
  }

  if (!current.data) {
    return (
      <Screen standalone>
        <Text style={styles.title} accessibilityRole="header">Sesiunea nu a putut fi verificată</Text>
        <Text style={styles.error} accessibilityRole="alert">{errorMessage(current.error)}</Text>
        <View style={styles.actions}>
          <Button variant="filled" label={current.isFetching ? 'Se verifică…' : 'Reîncearcă'} disabled={current.isFetching} onPress={() => void current.refetch()} />
          <Button label="Ieși din cont" onPress={logout} />
        </View>
      </Screen>
    )
  }

  const user = current.data
  if (!appRoles.includes(user.role)) {
    return (
      <Screen standalone>
        <Text style={styles.title} accessibilityRole="header">Cont fără acces la aplicație</Text>
        <Text style={styles.body}>
          Ești autentificat cu {user.email}, cu rolul {roleLabels[user.role]}. Cere administratorului acces la aplicație.
        </Text>
        <Button label="Ieși din cont" onPress={logout} />
      </Screen>
    )
  }

  return (
    <UserContext.Provider value={user}>
      <AppNavigator />
    </UserContext.Provider>
  )
}

export default function AppLayout() {
  const signedIn = useSession((state) => state.session !== null)
  const preview = useSession((state) => state.session?.kind === 'preview')
  const revision = useSession((state) => state.revision)
  if (preview) {
    return (
      <UserContext.Provider key={revision} value={previewUser}>
        <AppNavigator />
      </UserContext.Provider>
    )
  }
  // On sign-out this group can render once more before the navigator removes it; skip the
  // session check then rather than call the API without a token.
  if (!signedIn) return null
  // A session change remounts every signed-in screen, as the web app's root layout does.
  return <VerifiedApp key={revision} revision={revision} />
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.surface,
  },
  title: {
    ...type.title,
    color: colors.ink,
  },
  body: {
    ...type.body,
    color: colors.ink,
  },
  error: {
    ...type.body,
    color: colors.fault,
  },
  actions: {
    gap: 12,
  },
})
