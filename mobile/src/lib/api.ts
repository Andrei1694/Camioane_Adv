import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { sessionSignal, signOut, updateAccess, useSession } from '../auth/session'
import { isRole, isUserStatus } from './user'
import type { Credentials, User } from './user'
import type { FilePage, StoredFile } from './file'
import { downloadVideo } from './fileTransport'
import { deleteVideo } from '../features/screen/videoFiles'

// Port of admin/src/lib/api.ts, limited to the endpoints this app uses.
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function decodeUser(value: unknown): User {
  if (!record(value) || typeof value.id !== 'string' || typeof value.email !== 'string'
    || !isRole(value.role) || !isUserStatus(value.status)
    || typeof value.displayName !== 'string' || value.displayName.length > 200 || value.displayName.includes('\0')
    || !(value.phone === null || (typeof value.phone === 'string' && /^\+[1-9]\d{1,14}$/.test(value.phone)))
    || typeof value.createdAt !== 'string' || Number.isNaN(Date.parse(value.createdAt))
    || !(value.lastLoginAt === null || (typeof value.lastLoginAt === 'string' && !Number.isNaN(Date.parse(value.lastLoginAt))))) {
    throw new ApiError(0, 'Datele contului primite de la server sunt nevalide.')
  }
  return {
    id: value.id, email: value.email, role: value.role,
    displayName: value.displayName, phone: value.phone, status: value.status,
    createdAt: value.createdAt, lastLoginAt: value.lastLoginAt,
  }
}

function decodeUserResponse(value: unknown) {
  if (!record(value)) throw new ApiError(0, 'Serverul a trimis un răspuns nevalid.')
  return decodeUser(value.user)
}

function decodeAccess(value: unknown) {
  if (!record(value) || typeof value.accessToken !== 'string' || !value.accessToken || value.tokenType !== 'Bearer'
    || typeof value.expiresIn !== 'number' || !Number.isSafeInteger(value.expiresIn) || value.expiresIn <= 0) {
    throw new ApiError(0, 'Răspunsul de autentificare este nevalid.')
  }
  return { accessToken: value.accessToken, expiresIn: value.expiresIn }
}

function decodeLogin(value: unknown) {
  if (!record(value) || typeof value.refreshToken !== 'string' || !value.refreshToken
    || typeof value.sessionExpiresAt !== 'string' || !Number.isFinite(Date.parse(value.sessionExpiresAt))) {
    throw new ApiError(0, 'Răspunsul de autentificare este nevalid.')
  }
  return { ...decodeAccess(value), user: decodeUser(value.user), refreshToken: value.refreshToken,
    sessionExpiresAt: Date.parse(value.sessionExpiresAt) }
}

// In development the API usually runs on the computer that serves Metro, so reuse its address.
function developmentApiBase() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.protocol + '//' + window.location.hostname + ':3000'
  }
  const host = Constants.expoConfig?.hostUri?.split(':')[0]
  return host ? 'http://' + host + ':3000' : ''
}

// React Native's URL class doesn't validate, so check the shape here: a scheme, a host, an optional
// path, and no credentials, query or fragment.
const apiAddress = /^https?:\/\/[^\s/?#@]+(\/[^\s?#@]*)?$/

function apiBase() {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim()
  const base = configured || (__DEV__ ? developmentApiBase() : '')
  if (!base) throw new ApiError(0, 'Adresa serverului nu este configurată.')
  if (!apiAddress.test(base)) throw new ApiError(0, 'Adresa serverului este nevalidă.')
  if (!__DEV__ && !base.startsWith('https://')) throw new ApiError(0, 'Adresa serverului trebuie să folosească HTTPS.')
  return base.replace(/\/+$/, '')
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
  /** Milliseconds before the request gives up. */
  timeout?: number
}

interface RequestContext {
  token?: string
  revision: number
  globalSignal: AbortSignal
}

function requestContext(): RequestContext {
  return { revision: useSession.getState().revision, globalSignal: sessionSignal() }
}

// React Native has no global DOMException, so cancellations are plain errors named AbortError.
function cancelled(message = 'Cererea a fost anulată') {
  const error = new Error(message)
  error.name = 'AbortError'
  return error
}

// Drop late responses even if the underlying transport ignored cancellation.
function settle<T>(context: RequestContext, status: number, data: unknown, decode: (value: unknown) => T): T {
  if (context.globalSignal.aborted || context.revision !== useSession.getState().revision) {
    throw cancelled('Sesiunea s-a schimbat')
  }
  if (status < 200 || status > 299) {
    const message = record(data) && typeof data.error === 'string' ? data.error : 'Cererea a eșuat. Încearcă din nou.'
    throw new ApiError(status, message)
  }
  return decode(data)
}

async function request<T>(context: RequestContext, path: string, decode: (value: unknown) => T, options: RequestOptions = {}): Promise<T> {
  const timeout = AbortSignal.timeout(options.timeout ?? 15_000)
  const signal = AbortSignal.any([context.globalSignal, timeout, ...(options.signal ? [options.signal] : [])])
  try {
    // No `cache` option: React Native's fetch polyfill appends `_=<time>` to the URL for it.
    // API responses carry Cache-Control: no-store instead.
    const response = await fetch(apiBase() + path, {
      method: options.method ?? 'GET',
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(context.token ? { Authorization: 'Bearer ' + context.token } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    })
    const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined)
    return settle(context, response.status, data, decode)
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (context.globalSignal.aborted || options.signal?.aborted) throw cancelled()
    if (timeout.aborted) throw new ApiError(0, 'Serverul a răspuns prea târziu. Încearcă din nou.')
    throw new ApiError(0, 'Serverul nu răspunde. Verifică legătura la internet și încearcă din nou.')
  }
}

let renewal: { revision: number, promise: Promise<string> } | undefined

function accountFor(context: RequestContext) {
  const { session, revision } = useSession.getState()
  if (context.revision !== revision || context.globalSignal.aborted) throw cancelled()
  if (session?.kind === 'preview') {
    throw new ApiError(0, 'Previzualizarea locală nu are acces la server. Ieși și autentifică-te cu propriul cont.')
  }
  if (!session || session.expiresAt <= Date.now()) {
    throw new ApiError(0, 'Sesiunea a expirat. Autentifică-te din nou pentru acces la server.')
  }
  return session
}

async function accessToken(context: RequestContext, rejectedToken?: string) {
  const session = accountFor(context)
  // Renew shortly before issuing a request, except when the grant already lasts to day 30.
  const nearExpiry = session.accessExpiresAt < Math.min(Date.now() + 30_000, session.expiresAt)
  if (!session.refreshToken || (!nearExpiry && session.accessToken !== rejectedToken)) return session.accessToken
  if (renewal?.revision === context.revision) return renewal.promise
  const promise = request(context, '/users/mobile/refresh', decodeAccess, {
    method: 'POST', body: { refreshToken: session.refreshToken },
  }).then((grant) => {
    if (!updateAccess(session, grant)) throw cancelled()
    return grant.accessToken
  })
  renewal = { revision: context.revision, promise }
  try { return await promise } finally {
    if (renewal?.promise === promise) renewal = undefined
  }
}

async function withAccess<T>(run: (context: RequestContext) => Promise<T>) {
  const context = requestContext()
  try {
    const token = await accessToken(context)
    accountFor(context)
    try { return await run({ ...context, token }) } catch (error) {
      if (!(error instanceof ApiError && error.status === 401) || !accountFor(context).refreshToken) throw error
      // The server can expire a grant before the phone's clock does. Retry this read once.
      const replacement = await accessToken(context, token)
      accountFor(context)
      return await run({ ...context, token: replacement })
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      accountFor(context) // An old response must not sign out a new account or interrupt held playback at expiry.
      signOut('Sesiunea nu mai este validă. Autentifică-te din nou.')
    }
    throw error
  }
}

/** Clear the phone even when offline. When online, also revoke this device's renewal credential. */
export function logout() {
  const { session } = useSession.getState()
  signOut()
  if (session?.kind === 'account' && session.refreshToken) {
    void request(requestContext(), '/users/mobile/logout', () => undefined, {
      method: 'POST', body: { refreshToken: session.refreshToken },
    }).catch(() => {})
  }
}

function decodeFile(value: unknown): StoredFile {
  if (!record(value) || typeof value.id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value.id)
    || (value.ownerId !== null && typeof value.ownerId !== 'string')
    || typeof value.originalName !== 'string' || typeof value.mimeType !== 'string'
    || typeof value.size !== 'number' || !Number.isSafeInteger(value.size) || value.size < 0
    || typeof value.createdAt !== 'string' || Number.isNaN(Date.parse(value.createdAt))
    || (value.campaignPublishedAt !== undefined && (typeof value.campaignPublishedAt !== 'string' || Number.isNaN(Date.parse(value.campaignPublishedAt))))
    || value.downloadUrl !== '/files/' + value.id + '/download') throw new ApiError(0, 'Datele fișierului nu sunt valide.')
  return { id: value.id, ownerId: value.ownerId, originalName: value.originalName, mimeType: value.mimeType,
    size: value.size, createdAt: value.createdAt, downloadUrl: value.downloadUrl, campaignPublishedAt: value.campaignPublishedAt }
}

function decodeFilePage(value: unknown): FilePage {
  if (!record(value) || !Array.isArray(value.files) || typeof value.total !== 'number'
    || !Number.isSafeInteger(value.total) || value.total < 0) throw new ApiError(0, 'Lista fișierelor nu este validă.')
  return { files: value.files.map(decodeFile), total: value.total }
}

interface TransferOptions { signal: AbortSignal; onProgress?: (fraction: number) => void }
async function transfer<T>(context: RequestContext, options: TransferOptions, run: (signal: AbortSignal) => Promise<T>) {
  const timeout = AbortSignal.timeout(10 * 60_000)
  const signal = AbortSignal.any([context.globalSignal, timeout, options.signal])
  try { return await run(signal) } catch (error) {
    if (context.globalSignal.aborted || options.signal.aborted) throw cancelled()
    if (timeout.aborted) throw new ApiError(0, 'Transferul a durat prea mult. Încearcă din nou.')
    if (error instanceof ApiError) throw error
    throw new ApiError(0, 'Transferul a eșuat. Verifică conexiunea și încearcă din nou.')
  }
}

export const api = {
  login: (credentials: Credentials) => request(requestContext(), '/users/mobile/login', decodeLogin, { method: 'POST', body: credentials }),
  me: (signal: AbortSignal) => withAccess((context) => request(context, '/users/me', decodeUserResponse, { signal })),
  files: (offset: number, signal: AbortSignal, limit = 50) => withAccess((context) =>
    request(context, `/files?limit=${limit}&offset=${offset}`, decodeFilePage, { signal })),
  fleetFiles: (offset: number, signal: AbortSignal) => withAccess((context) =>
    request(context, `/files/fleet?limit=100&offset=${offset}`, decodeFilePage, { signal })),
  downloadFile: (file: StoredFile, options: TransferOptions) => withAccess((context) => transfer(context, options, async (signal) => {
    // Validate even caller-provided metadata before attaching a bearer token.
    const path = decodeFile(file).downloadUrl
    const result = await downloadVideo(apiBase() + path, file.originalName, {
      ...options, signal, headers: { Authorization: 'Bearer ' + context.token },
    })
    try {
      signal.throwIfAborted()
      return settle(context, result.status, result.body, () => {
        if (!result.video) throw new ApiError(0, 'Fișierul descărcat este gol.')
        return result.video
      })
    } catch (error) {
      if (result.video) await deleteVideo(result.video)
      throw error
    }
  })),
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Operația a eșuat. Încearcă din nou.'
}
