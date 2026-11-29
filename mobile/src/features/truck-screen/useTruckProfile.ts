import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { decodeProfile, defaultProfile } from './profile'
import type { TruckProfile } from './profile'
import { readProfile, writeProfile } from './profileStorage'

// Shared by the calibration and playlist screens, including while navigation is settling.
let writes: Promise<void> = Promise.resolve()

/** Re-reads on focus so the playlist picks up changes made on the calibration screen. */
export function useTruckProfile() {
  const [profile, setProfile] = useState<TruckProfile | null>(null)
  const [error, setError] = useState('')

  useFocusEffect(useCallback(() => {
    let active = true
    async function load() {
      await writes.catch(() => {})
      let next = defaultProfile()
      let warning = ''
      try { next = decodeProfile(await readProfile()) } catch {
        warning = 'Calibrarea salvată nu a putut fi citită. Se folosesc pozițiile implicite; calibrează din nou.'
      }
      if (!active) return
      setError(warning)
      // Keep the identity of an unchanged profile: a new one means the clips must be prepared again.
      setProfile((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next)
    }
    void load()
    return () => { active = false }
  }, []))

  function update(next: TruckProfile) {
    setProfile(next)
    setError('')
    const saving = writes.catch(() => {}).then(() => writeProfile(JSON.stringify(next)))
    writes = saving
    saving.catch(() => setError('Calibrarea nu a putut fi salvată pe telefon. Ajustarea este temporară; încearcă din nou.'))
  }

  return { profile, error, update }
}
