import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import { QueryClientProvider } from '@tanstack/react-query'
import { hydrateSession, startSessionSync, useSession } from '../auth/session'
import { queryClient } from '../lib/queryClient'
import { colors } from '../lib/theme'

// Keep the splash screen up until the saved session is ready.
void SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const hydrated = useSession((state) => state.hydrated)
  const signedIn = useSession((state) => state.session !== null || state.preview)

  useEffect(() => {
    void hydrateSession()
    return startSessionSync()
  }, [])

  useEffect(() => {
    if (hydrated) SplashScreen.hide()
  }, [hydrated])

  if (!hydrated) return null

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ground } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  )
}
