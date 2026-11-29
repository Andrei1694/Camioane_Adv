const key = 'camioane.truck-screen.v1'

export async function readProfile() {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(key)
}

export async function writeProfile(text: string) {
  window.localStorage.setItem(key, text)
}
