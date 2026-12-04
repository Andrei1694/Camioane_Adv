import { AppState } from 'react-native'
import { create } from 'zustand'
import { queryClient } from '../lib/queryClient'
import * as storage from './storage'

export interface AccessGrant {
  accessToken: string
  expiresIn: number
}

interface AccountSession {
  kind: 'account'
  accessToken: string
  accessExpiresAt: number
  refreshToken?: string
  expiresAt: number
}

interface PreviewSession {
  kind: 'preview'
  expiresAt: number
}

type Session = AccountSession | PreviewSession

interface SessionState {
  session: Session | null
  held: boolean
  expired: boolean
  revision: number
  /** The saved session has been read from platform storage. */
  hydrated: boolean
  notice: string
  message: string
}

const storageKey = 'camioane.session.v1'
const previewLifetime = 30 * 24 * 60 * 60 * 1000
const expiredMessage = 'Sesiunea a expirat. Autentifică-te din nou.'

function parseSession(saved: string | null): Session | null {
  if (!saved) return null
  try {
    const value: unknown = JSON.parse(saved)
    if (typeof value !== 'object' || value === null || !('expiresAt' in value)
      || typeof value.expiresAt !== 'number' || !Number.isFinite(value.expiresAt) || value.expiresAt <= Date.now()) return null
    const expiresAt = value.expiresAt
    if ('kind' in value && value.kind === 'preview') return { kind: 'preview', expiresAt }
    if (!('accessToken' in value) || typeof value.accessToken !== 'string' || !value.accessToken) return null
    const accessToken = value.accessToken
    // Older builds saved one-hour accounts without a renewal credential.
    if (!('kind' in value)) return { kind: 'account', accessToken, accessExpiresAt: expiresAt, expiresAt }
    if (value.kind !== 'account' || !('accessExpiresAt' in value) || typeof value.accessExpiresAt !== 'number'
      || !Number.isFinite(value.accessExpiresAt) || !('refreshToken' in value) || typeof value.refreshToken !== 'string'
      || !value.refreshToken) return null
    return { kind: 'account', accessToken, accessExpiresAt: value.accessExpiresAt, refreshToken: value.refreshToken, expiresAt }
  } catch {
    // Malformed or outdated saved sessions never authenticate a user.
  }
  return null
}

export const useSession = create<SessionState>(() => ({
  session: null, held: false, expired: false, revision: 0, hydrated: false, notice: '', message: '',
}))
let requests = new AbortController()
let writes = Promise.resolve()
let hydration: Promise<void> | undefined

export function sessionSignal() {
  return requests.signal
}

// Writes run one after another, so a quick sign-in then sign-out can't land out of order.
function persist(session: Session | null) {
  writes = writes.then(async () => {
    try {
      if (session) await storage.setItemAsync(storageKey, JSON.stringify(session))
      else await storage.deleteItemAsync(storageKey)
      useSession.setState({ notice: '' })
    } catch {
      useSession.setState({ notice: storage.storageNotice })
    }
  })
}

async function loadSession() {
  try {
    const saved = await storage.getItemAsync(storageKey)
    const session = parseSession(saved)
    if (saved && !session) persist(null)
    useSession.setState({ session, hydrated: true, message: saved && !session ? expiredMessage : '' })
  } catch {
    useSession.setState({ session: null, hydrated: true, notice: storage.storageNotice })
  }
}

/** Reads the saved session once. The app shows its splash screen until this settles. */
export function hydrateSession() {
  hydration ??= loadSession()
  return hydration
}

function replaceSession(session: Session | null, message = '') {
  requests.abort()
  requests = new AbortController()
  void queryClient.cancelQueries()
  queryClient.clear()
  persist(session)
  useSession.setState((state) => ({ session, held: false, expired: false, revision: state.revision + 1, message }))
}

/**
 * Offline sign-in for local conversion and HDMI playback in every build, Release included:
 * no token, saved credentials, or API login, so it never reaches server data.
 */
export function signInOffline(username: string, password: string) {
  if (username !== 'admin' || password !== 'admin') return false
  replaceSession({ kind: 'preview', expiresAt: Date.now() + previewLifetime })
  return true
}

function accessExpiry({ accessToken, expiresIn }: AccessGrant) {
  // JWT expiry is only a UI scheduling hint; /users/me verifies authenticity.
  let expiresAt = Date.now() + expiresIn * 1000
  try {
    const encoded = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload: unknown = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=')))
    if (typeof payload === 'object' && payload !== null && 'exp' in payload
      && typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
      expiresAt = Math.min(expiresAt, payload.exp * 1000)
    }
  } catch {
    // The backend remains authoritative if a token cannot be decoded here.
  }
  return expiresAt
}

export function signIn(grant: AccessGrant & { refreshToken: string, sessionExpiresAt: number }) {
  replaceSession({ kind: 'account', accessToken: grant.accessToken, accessExpiresAt: accessExpiry(grant),
    refreshToken: grant.refreshToken, expiresAt: grant.sessionExpiresAt })
}

/** Replacing only the access token keeps the active playlist and outstanding requests mounted. */
export function updateAccess(session: AccountSession, grant: AccessGrant) {
  if (useSession.getState().session !== session || session.expiresAt <= Date.now()) return false
  const updated = { ...session, accessToken: grant.accessToken, accessExpiresAt: accessExpiry(grant) }
  persist(updated)
  useSession.setState({ session: updated })
  return true
}

export function signOut(message = '') {
  replaceSession(null, message)
}

/** A started playlist can keep playing local files until its screen loses focus. */
export function holdSession() {
  const { revision, session } = useSession.getState()
  if (session && session.expiresAt > Date.now()) useSession.setState({ held: true })
  return () => {
    const state = useSession.getState()
    if (state.revision === revision && state.held) useSession.setState({ held: false })
  }
}

/** Timers pause in the background, so also enforce the deadline on return. */
export function startSessionSync() {
  let timer: ReturnType<typeof setTimeout> | undefined
  function scheduleExpiry() {
    clearTimeout(timer)
    const { session, held, expired } = useSession.getState()
    if (!session) return
    const remaining = session.expiresAt - Date.now()
    if (remaining > 0 && !expired) timer = setTimeout(scheduleExpiry, Math.min(remaining, 2_147_483_647))
    else if (!held) signOut(expiredMessage)
    else if (!expired) {
      requests.abort()
      useSession.setState({ expired: true })
    }
  }
  const unsubscribe = useSession.subscribe(scheduleExpiry)
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') scheduleExpiry()
  })
  scheduleExpiry()
  return () => {
    unsubscribe()
    clearTimeout(timer)
    appState.remove()
  }
}
