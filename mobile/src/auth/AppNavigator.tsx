import { useState } from 'react'
import { Stack } from 'expo-router'
import { Pressable, StyleSheet, Text } from 'react-native'
import { useCurrentUser } from './currentUser'
import { useSession } from './session'
import { logout } from '../lib/api'
import { roleLabels } from '../lib/user'
import { colors, type } from '../lib/theme'
import Button from '../components/Button'
import Icon from '../components/Icon'
import { ListRow, ListSection } from '../components/ListSection'
import Sheet from '../components/Sheet'

export default function AppNavigator() {
  const [account, setAccount] = useState(false)
  const user = useCurrentUser()
  const preview = useSession((state) => state.session?.kind === 'preview')
  function accountButton() {
    return <Pressable accessibilityRole="button" accessibilityLabel="Cont" onPress={() => setAccount(true)} style={styles.account}>
      <Icon name="person.crop.circle" size={27} fixedSize /></Pressable>
  }
  return <>
    <Stack screenOptions={{ headerTintColor: colors.tint, headerTitleStyle: { color: colors.ink }, headerStyle: { backgroundColor: colors.ground },
      contentStyle: { backgroundColor: colors.ground }, headerShadowVisible: false, headerRight: accountButton }}>
      <Stack.Screen name="index" options={{ title: 'Playlist HDMI', headerLargeTitleEnabled: true, headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: colors.ground }, headerLargeTitleStyle: { color: colors.ink } }} />
      <Stack.Screen name="calibration" options={{ title: 'Calibrare ecrane', headerBackTitle: 'Înapoi' }} />
      <Stack.Screen name="playlist" options={{ headerShown: false }} />
    </Stack>
    {account ? <Sheet title="Cont" onClose={() => setAccount(false)}>
      <ListSection><ListRow label={user.email} detail={preview ? 'Operator · Previzualizare locală' : roleLabels[user.role]} /></ListSection>
      <Text style={styles.note}>Traseele și turele nu sunt încă disponibile în aplicație.</Text>
      <Button label="Ieși din cont" variant="destructive" onPress={logout} />
    </Sheet> : null}
  </>
}

const styles = StyleSheet.create({
  account: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, note: { ...type.body, color: colors.inkMuted },
})
