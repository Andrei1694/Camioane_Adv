import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { sessionSignal, signOut, useSession } from '../auth/session'
import { isRole, isUserStatus } from './user'
import type { Credentials, User } from './user'
import type { FilePage, StoredFile } from './file'
import { downloadVideo, uploadVideo } from './fileTransport'
import { deleteVideo } from '../features/screen/videoFiles'
import type { LocalVideo } from '../features/screen/types'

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
    throw new ApiError(0, 'The API returned an unexpected user response.')
  }
  return {
    id: value.id, email: value.email, role: value.role,
    displayName: value.displayName, phone: value.phone, status: value.status,
    createdAt: value.createdAt, lastLoginAt: value.lastLoginAt,
  }
}

function decodeUserResponse(value: unknown) {
  if (!record(value)) throw new ApiError(0, 'The API returned an unexpected response.')
  return decodeUser(value.user)
}

function decodeLogin(value: unknown) {
  if (!record(value) || typeof value.accessToken !== 'string' || value.tokenType !== 'Bearer'
    || typeof value.expiresIn !== 'number' || !Number.isFinite(value.expiresIn) || value.expiresIn <= 0) {
    throw new ApiError(0, 'The API returned an unexpected sign-in response.')
  }
  return { user: decodeUser(value.user), accessToken: value.accessToken, expiresIn: value.expiresIn }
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
  if (!base) throw new ApiError(0, 'The API address is not configured.')
  if (!apiAddress.test(base)) throw new ApiError(0, 'The API address is invalid.')
  if (!__DEV__ && !base.startsWith('https://')) throw new ApiError(0, 'The API address must use HTTPS.')
  return base.replace(/\/+$/, '')
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
  authenticated?: boolean
  /** Milliseconds before the request gives up. */
  timeout?: number
}

interface RequestContext {
  token?: string
  revision: number
  globalSignal: AbortSignal
}

function begin(authenticated: boolean): RequestContext {
  const state = useSession.getState()
  if (authenticated && state.preview) {
    throw new ApiError(0, 'Local preview has no backend account. Sign out and use your account to access server data.')
  }
  // A foreground refetch can run before the expiry timer resumes.
  if (authenticated && (state.expired || (state.session && state.session.expiresAt <= Date.now()))) {
    throw new ApiError(0, 'Your session expired. Please sign in again to access server data.')
  }
  return { token: authenticated ? state.session?.accessToken : undefined, revision: state.revision, globalSignal: sessionSignal() }
}

// React Native has no global DOMException, so cancellations are plain errors named AbortError.
function cancelled(message = 'Request cancelled') {
  const error = new Error(message)
  error.name = 'AbortError'
  return error
}

// Drops responses that arrive after a session change, signs out on 401, then decodes.
function settle<T>(context: RequestContext, status: number, data: unknown, decode: (value: unknown) => T): T {
  if (context.globalSignal.aborted || context.revision !== useSession.getState().revision) {
    throw cancelled('Session changed')
  }
  if (status < 200 || status > 299) {
    if (status === 401 && context.token) signOut('Your session is no longer valid. Please sign in again.')
    const message = record(data) && typeof data.error === 'string' ? data.error : 'The request failed. Please try again.'
    throw new ApiError(status, message)
  }
  return decode(data)
}

async function request<T>(path: string, decode: (value: unknown) => T, options: RequestOptions = {}): Promise<T> {
  const context = begin(options.authenticated !== false)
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
    if (timeout.aborted) throw new ApiError(0, 'The API took too long to respond. Please try again.')
    throw new ApiError(0, 'Could not reach the API. Check your connection and try again.')
  }
}

function decodeFile(value: unknown): StoredFile {
  if (!record(value) || typeof value.id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value.id)
    || (value.ownerId !== null && typeof value.ownerId !== 'string')
    || typeof value.originalName !== 'string' || typeof value.mimeType !== 'string'
    || typeof value.size !== 'number' || !Number.isSafeInteger(value.size) || value.size < 0
    || typeof value.createdAt !== 'string' || Number.isNaN(Date.parse(value.createdAt))
    || value.downloadUrl !== '/files/' + value.id + '/download') throw new ApiError(0, 'Datele fișierului nu sunt valide.')
  return { id: value.id, ownerId: value.ownerId, originalName: value.originalName, mimeType: value.mimeType,
    size: value.size, createdAt: value.createdAt, downloadUrl: value.downloadUrl }
}

function decodeFilePage(value: unknown): FilePage {
  if (!record(value) || !Array.isArray(value.files) || typeof value.total !== 'number'
    || !Number.isSafeInteger(value.total) || value.total < 0) throw new ApiError(0, 'Lista fișierelor nu este validă.')
  return { files: value.files.map(decodeFile), total: value.total }
}

interface TransferOptions { signal: AbortSignal; onProgress?: (fraction: number) => void }
async function transfer<T>(options: TransferOptions, run: (context: RequestContext, signal: AbortSignal) => Promise<T>) {
  const context = begin(true)
  const timeout = AbortSignal.timeout(10 * 60_000)
  const signal = AbortSignal.any([context.globalSignal, timeout, options.signal])
  try { return await run(context, signal) } catch (error) {
    if (context.globalSignal.aborted || options.signal.aborted) throw cancelled()
    if (timeout.aborted) throw new ApiError(0, 'Transferul a durat prea mult. Încearcă din nou.')
    if (error instanceof ApiError) throw error
    throw new ApiError(0, 'Transferul a eșuat. Verifică conexiunea și încearcă din nou.')
  }
}

export const api = {
  login: (credentials: Credentials) => request('/users/login', decodeLogin, { method: 'POST', body: credentials, authenticated: false }),
  me: (signal: AbortSignal) => request('/users/me', decodeUserResponse, { signal }),
  files: (offset: number, signal: AbortSignal) => request(`/files?limit=50&offset=${offset}`, decodeFilePage, { signal }),
  downloadFile: (file: StoredFile, options: TransferOptions) => transfer(options, async (context, signal) => {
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
  }),
  uploadFile: (file: LocalVideo, options: TransferOptions) => transfer(options, async (context, signal) => {
    const result = await uploadVideo(apiBase() + '/files', file, { ...options, signal, headers: { Authorization: 'Bearer ' + context.token } })
    signal.throwIfAborted()
    return settle(context, result.status, result.body, (value) => {
      if (!record(value)) throw new ApiError(0, 'Răspunsul la salvare nu este valid.')
      return decodeFile(value.file)
    })
  }),
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
}
