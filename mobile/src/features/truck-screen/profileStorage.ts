import { File, Paths } from 'expo-file-system'

// A phone setting, not an account one: it describes the truck this phone and adapter drive.
const settings = new File(Paths.document, 'truck-screen.json')

export async function readProfile() {
  return settings.exists ? settings.text() : null
}

export async function writeProfile(text: string) {
  const temporary = new File(Paths.document, 'truck-screen.next.json')
  await temporary.write(text)
  await temporary.move(settings, { overwrite: true })
}
