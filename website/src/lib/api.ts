import type { UploadedVideo, CampaignQuote, QuoteInput, SubmissionInput, SavedCampaign } from './submissions'
import { maxVideoUploadBytes } from './submissions'
import type { BillingFields, BillingProfiles, CustomerType } from './billing'
import { getEmailError } from './user'
import { sessionSignal, signOut, useSession } from '../auth/session'
import { roles } from './user'
import type { Credentials, LoginResult, User } from './user'

// Only account routes call the API. The public landing page remains independent of the backend.

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function apiBase() {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim()
  const base = configured || (import.meta.env.DEV ? 'http://localhost:3000' : '')
  if (!base) throw new ApiError(0, 'The API address is not configured.')
  const url = new URL(base, window.location.origin)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new ApiError(0, 'The API address is invalid.')
  }
  return url.href.replace(/\/$/, '')
}

export function isApiConfigured() {
  try {
    apiBase()
    return true
  } catch {
    return false
  }
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function decodeAvatar(value: unknown, userId: string): User['avatar'] | undefined {
  if (value === null) return null
  if (!record(value) || value.url !== '/users/' + userId + '/avatar' || !isTimestamp(value.updatedAt)) return undefined
  return { url: '/users/' + userId + '/avatar', updatedAt: value.updatedAt }
}

function decodeUser(value: unknown): User {
  const avatar = record(value) && typeof value.id === 'string' ? decodeAvatar(value.avatar, value.id) : undefined
  if (!record(value) || typeof value.id !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value.id)
    || typeof value.email !== 'string' || !value.email
    || typeof value.displayName !== 'string' || value.displayName.length > 200 || value.displayName.includes('\0')
    || !(value.phone === null || (typeof value.phone === 'string' && /^\+[1-9]\d{1,14}$/.test(value.phone)))
    || !roles.some((role) => role === value.role)
    || (value.status !== 'ACTIVE' && value.status !== 'DISABLED')
    || !isTimestamp(value.createdAt) || !(value.lastLoginAt === null || isTimestamp(value.lastLoginAt))
    || avatar === undefined) {
    throw new ApiError(0, 'The API returned an unexpected account response.')
  }
  return {
    id: value.id, email: value.email, displayName: value.displayName, phone: value.phone,
    role: value.role as User['role'], status: value.status,
    avatar,
    createdAt: value.createdAt, lastLoginAt: value.lastLoginAt,
  }
}

function decodeLogin(value: unknown): LoginResult {
  if (!record(value) || typeof value.accessToken !== 'string' || !value.accessToken.trim()
    || value.tokenType !== 'Bearer' || typeof value.expiresIn !== 'number'
    || !Number.isFinite(value.expiresIn) || value.expiresIn <= 0) {
    throw new ApiError(0, 'The API returned an unexpected login response.')
  }
  return { user: decodeUser(value.user), accessToken: value.accessToken, expiresIn: value.expiresIn }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  /** Milliseconds before the request gives up; 15 s by default. */
  timeout?: number
  authenticated?: boolean
  sessionBound?: boolean
}

async function request<T>(path: string, decode: (value: unknown) => T, options: RequestOptions = {}): Promise<T> {
  const state = useSession.getState()
  const token = options.authenticated ? state.session?.accessToken : undefined
  const globalSignal = options.authenticated || options.sessionBound ? sessionSignal() : undefined
  if (options.authenticated && (!token || state.session!.expiresAt <= Date.now())) {
    signOut('Sesiunea ta a expirat. Autentifică-te din nou.')
    throw new ApiError(401, 'Unauthorized')
  }
  const signal = AbortSignal.any([
    AbortSignal.timeout(options.timeout ?? 15_000),
    ...(options.signal ? [options.signal] : []), ...(globalSignal ? [globalSignal] : []),
  ])
  try {
    const response = await fetch(apiBase() + path, {
      method: options.method ?? 'GET',
      credentials: 'omit',
      cache: 'no-store',
      headers: {
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    })
    const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined)
    if (options.signal?.aborted || (globalSignal && (globalSignal.aborted || state.revision !== useSession.getState().revision))) {
      throw new DOMException('Request cancelled', 'AbortError')
    }
    if (!response.ok) {
      if (response.status === 401 && token) signOut('Sesiunea ta nu mai este validă. Autentifică-te din nou.')
      const message = record(data) && typeof data.error === 'string' ? data.error : 'The request failed. Please try again.'
      throw new ApiError(response.status, message)
    }
    return decode(data)
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (options.signal?.aborted || globalSignal?.aborted) throw new DOMException('Request cancelled', 'AbortError')
    if (signal.aborted) throw new ApiError(0, 'The API took too long to respond. Please try again.')
    throw new ApiError(0, 'Could not reach the API. Check your connection and try again.')
  }
}

function decodeBillingProfile(data: unknown): BillingProfiles[number] {
  if (!record(data) || typeof data.id !== 'string' || !/^[0-9a-f-]{36}$/.test(data.id)
    || typeof data.name !== 'string' || !data.name.trim() || data.name.length > 200
    || typeof data.address !== 'string' || !data.address.trim() || data.address.length > 500
    || typeof data.email !== 'string' || getEmailError(data.email) || !isTimestamp(data.updatedAt)
    || typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version < 1
    || !['COMPANY', 'INDIVIDUAL'].includes(String(data.customerType))) throw new ApiError(0, 'Invalid billing response');
  const type = data.customerType === 'COMPANY' ? 'company' : 'individual';
  if (type === 'company' && (typeof data.cui !== 'string' || !/^(RO)?[1-9]\d{1,9}$/.test(data.cui))) throw new ApiError(0, 'Invalid billing response');
  if (type === 'individual' && (typeof data.phone !== 'string' || !/^\+?\d{7,15}$/.test(data.phone))) throw new ApiError(0, 'Invalid billing response');
  return { id: data.id, version: data.version, type, name: data.name, address: data.address, email: data.email,
    cui: typeof data.cui === 'string' ? data.cui : '', phone: typeof data.phone === 'string' ? data.phone : '' };
}

function decodeQuote(value: unknown): CampaignQuote {
  if (!record(value) || value.currency !== 'RON' || value.capacityConfirmed !== false || typeof value.endLocal !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.endLocal)) throw new ApiError(0, 'Invalid campaign quote');
  for (const key of ['durationSeconds', 'unitPriceMinor', 'playbacks', 'operatingDays', 'budgetMinor', 'creditAppliedMinor', 'dueMinor']) if (typeof value[key] !== 'number' || !Number.isSafeInteger(value[key]) || (value[key] as number) < 0) throw new ApiError(0, 'Invalid campaign quote');
  if ((value.creditAppliedMinor as number) + (value.dueMinor as number) !== value.budgetMinor) throw new ApiError(0, 'Invalid campaign totals');
  return value as unknown as CampaignQuote;
}
export function decodeSavedCampaign(value: unknown): SavedCampaign {
  if (!record(value) || typeof value.id !== 'string' || typeof value.name !== 'string' || !['Start', 'Plus'].includes(String(value.product))
    || !['UNDER_REVIEW', 'AWAITING_PAYMENT', 'APPROVED', 'REJECTED', 'DELETED'].includes(String(value.status)) || !['CREDIT_COVERED', 'PENDING'].includes(String(value.paymentStatus))
    || typeof value.startLocal !== 'string' || !isTimestamp(value.createdAt) || !record(value.file) || typeof value.file.id !== 'string'
    || typeof value.file.originalName !== 'string' || value.file.downloadUrl !== '/files/' + value.file.id + '/download'
    || !record(value.billingSnapshot) || typeof value.billingSnapshot.name !== 'string' || typeof value.billingSnapshot.address !== 'string' || typeof value.billingSnapshot.email !== 'string') throw new ApiError(0, 'Invalid saved campaign');
  decodeQuote(value);
  if ((value.file.mimeType !== undefined && typeof value.file.mimeType !== 'string')
    || (value.file.size !== undefined && (typeof value.file.size !== 'number' || !Number.isSafeInteger(value.file.size) || value.file.size < 0))
    || (value.file.durationSeconds !== undefined && value.file.durationSeconds !== null && (typeof value.file.durationSeconds !== 'number' || !Number.isFinite(value.file.durationSeconds) || value.file.durationSeconds <= 0))
    || (value.file.preview !== undefined && value.file.preview !== null && (!record(value.file.preview) || !['QUEUED', 'PROCESSING', 'READY', 'FAILED'].includes(String(value.file.preview.status))
      || (value.file.preview.size !== null && (typeof value.file.preview.size !== 'number' || !Number.isSafeInteger(value.file.preview.size) || value.file.preview.size < 0))))) throw new ApiError(0, 'Invalid campaign file metadata');
  return value as unknown as SavedCampaign;
}
function uploadVideo(file: File, progress: (loaded: number, total: number) => void, signal?: AbortSignal): Promise<UploadedVideo> {
  if (file.size > maxVideoUploadBytes) return Promise.reject(new ApiError(413, 'The video exceeds the 2 GB upload limit.'));
  const state = useSession.getState();
  if (!state.session) return Promise.reject(new ApiError(401, 'Unauthorized'));
  const global = sessionSignal();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let completed = false;
    function finish(error?: Error, value?: UploadedVideo) {
      if (completed) return;
      completed = true;
      signal?.removeEventListener('abort', abort);
      global.removeEventListener('abort', abort);
      if (error) reject(error); else resolve(value!);
    }
    function abort() { xhr.abort(); finish(new DOMException('Cancelled', 'AbortError')); }
    if (signal?.aborted || global.aborted) { abort(); return; }
    xhr.open('POST', apiBase() + '/files/campaign');
    xhr.timeout = 600000;
    xhr.setRequestHeader('Authorization', 'Bearer ' + state.session!.accessToken);
    xhr.upload.onprogress = (event) => { if (!completed) progress(event.loaded, event.lengthComputable ? event.total : file.size); };
    xhr.onerror = () => finish(new ApiError(0, 'Upload failed. Check your connection.'));
    xhr.ontimeout = () => finish(new ApiError(0, 'Upload timed out.'));
    xhr.onabort = () => finish(new DOMException('Cancelled', 'AbortError'));
    xhr.onload = () => {
      if (global.aborted || state.revision !== useSession.getState().revision) { abort(); return; }
      let data: unknown;
      try { data = JSON.parse(xhr.responseText); } catch { finish(new ApiError(0, 'Invalid upload response')); return; }
      if (xhr.status === 401) signOut('Sesiunea nu mai este validă.');
      if (xhr.status < 200 || xhr.status >= 300) { finish(new ApiError(xhr.status, record(data) && typeof data.error === 'string' ? data.error : 'Upload failed')); return; }
      const value = record(data) ? data.file : null;
      if (!record(value) || typeof value.id !== 'string' || !['video/mp4', 'video/quicktime'].includes(String(value.mimeType)) || typeof value.originalName !== 'string' || typeof value.size !== 'number'
        || typeof value.durationSeconds !== 'number' || !Number.isFinite(value.durationSeconds) || value.durationSeconds <= 0) { finish(new ApiError(0, 'Invalid video metadata')); return; }
      finish(undefined, { id: value.id, size: value.size, originalName: value.originalName, durationSeconds: value.durationSeconds });
    };
    signal?.addEventListener('abort', abort, { once: true });
    global.addEventListener('abort', abort, { once: true });
    const body = new FormData(); body.append('file', file); xhr.send(body);
  });
}

export interface VideoPreview {
  fileId: string
  status: 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED'
  progress: number
  size: number | null
  errorCode: string | null
  downloadUrl: string | null
}
function decodePreview(data: unknown, id: string): VideoPreview {
  const value = record(data) ? data.preview : null
  if (!record(value) || value.fileId !== id || !['QUEUED', 'PROCESSING', 'READY', 'FAILED'].includes(String(value.status))
    || typeof value.progress !== 'number' || !Number.isInteger(value.progress) || value.progress < 0 || value.progress > 100
    || !(value.errorCode === null || typeof value.errorCode === 'string')
    || !(value.size === null || (typeof value.size === 'number' && Number.isSafeInteger(value.size) && value.size > 0))
    || (value.status === 'READY' ? value.downloadUrl !== '/files/' + id + '/preview/download' || value.size === null || value.progress !== 100 : value.downloadUrl !== null)) throw new ApiError(0, 'Invalid video preview response')
  return value as unknown as VideoPreview
}

async function downloadVideo(id: string, signal?: AbortSignal, preview = false) {
  const state = useSession.getState()
  const global = sessionSignal()
  if (!state.session) throw new ApiError(401, 'Unauthorized')
  const response = await fetch(apiBase() + '/files/' + encodeURIComponent(id) + (preview ? '/preview/download' : '/download'), {
    credentials: 'omit', cache: 'no-store', headers: { Authorization: 'Bearer ' + state.session.accessToken },
    signal: AbortSignal.any([global, AbortSignal.timeout(600000), ...(signal ? [signal] : [])]),
  })
  if (response.status === 401) signOut()
  if (!response.ok) throw new ApiError(response.status, 'Download failed')
  const blob = await response.blob()
  if (signal?.aborted || global.aborted || state.revision !== useSession.getState().revision) throw new DOMException('Cancelled', 'AbortError')
  return blob
}

export const api = {
  promotion: (signal: AbortSignal) => request('/campaign-submissions/promotion', (data) => {
    const value = record(data) ? data.promotion : null;
    if (!record(value) || value.currency !== 'RON' || ![value.grantMinor, value.usedMinor, value.availableMinor].every((n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)
      || (value.grantMinor as number) - (value.usedMinor as number) !== value.availableMinor) throw new ApiError(0, 'Invalid promotion response');
    return { grantMinor: value.grantMinor as number, usedMinor: value.usedMinor as number, availableMinor: value.availableMinor as number };
  }, { authenticated: true, signal }),
  campaign: (id: string, signal: AbortSignal) => request('/campaign-submissions/' + encodeURIComponent(id), (data) => {
    if (!record(data)) throw new ApiError(0, 'Invalid campaign response');
    return decodeSavedCampaign(data.campaign);
  }, { authenticated: true, signal }),
  removeBillingProfile: (userId: string, id: string, version: number) => request('/users/' + encodeURIComponent(userId) + '/billing-profiles/' + encodeURIComponent(id), (data) => {
    if (!record(data) || data.deleted !== true) throw new ApiError(0, 'Invalid billing response');
    return true;
  }, { method: 'DELETE', body: { version }, authenticated: true }),
  saveProfile: (fields: { displayName: string, phone: string | null }) => request('/users/me', (data) => {
    if (!record(data)) throw new ApiError(0, 'Invalid account response');
    return decodeUser(data.user);
  }, { method: 'PUT', body: fields, authenticated: true }),
  uploadVideo,
  ensureVideoPreview: (id: string, signal?: AbortSignal) => request('/files/' + encodeURIComponent(id) + '/preview', (data) => decodePreview(data, id), { method: 'POST', authenticated: true, signal }),
  videoPreview: (id: string, signal?: AbortSignal) => request('/files/' + encodeURIComponent(id) + '/preview', (data) => decodePreview(data, id), { authenticated: true, signal }),
  downloadPreview: (id: string, signal?: AbortSignal) => downloadVideo(id, signal, true),
  campaignQuote: (input: QuoteInput, signal?: AbortSignal) => request('/campaign-submissions/quote', (data) => {
    if (!record(data)) throw new ApiError(0, 'Invalid campaign quote'); return decodeQuote(data.quote);
  }, { method: 'POST', body: input, authenticated: true, signal }),
  submitCampaign: (input: SubmissionInput, signal?: AbortSignal) => request('/campaign-submissions', (data) => {
    if (!record(data)) throw new ApiError(0, 'Invalid campaign response'); return decodeSavedCampaign(data.campaign);
  }, { method: 'POST', body: input, authenticated: true, signal }),
  campaigns: (offset: number, signal: AbortSignal) => request('/campaign-submissions?limit=20&offset=' + offset, (data) => {
    if (!record(data) || !Array.isArray(data.campaigns) || typeof data.total !== 'number') throw new ApiError(0, 'Invalid campaign list');
    return { campaigns: data.campaigns.map(decodeSavedCampaign), total: data.total };
  }, { authenticated: true, signal }),
  downloadVideo,
  billingProfiles: (userId: string, signal: AbortSignal): Promise<BillingProfiles> => request('/users/' + encodeURIComponent(userId) + '/billing-profiles', (data) => {
    if (!record(data) || !Array.isArray(data.profiles)) throw new ApiError(0, 'Invalid billing response');
    return data.profiles.map(decodeBillingProfile);
  }, { signal, authenticated: true }),
  saveBillingProfile: (userId: string, type: CustomerType, fields: BillingFields, signal?: AbortSignal) => {
    const path = '/users/' + encodeURIComponent(userId) + '/billing-profiles' + (fields.id ? '/' + encodeURIComponent(fields.id) : '');
    const body = { type, name: fields.name, address: fields.address, email: fields.email,
      ...(type === 'company' ? { cui: fields.cui } : { phone: fields.phone }), ...(fields.id ? { version: fields.version } : {}) };
    return request(path, (data) => {
      if (!record(data)) throw new ApiError(0, 'Invalid billing response');
      return decodeBillingProfile(data.profile);
    }, { method: fields.id ? 'PUT' : 'POST', body, authenticated: true, signal });
  },
  register: (credentials: Credentials, signal?: AbortSignal) => request('/users/register', decodeLogin, {
    method: 'POST', body: credentials, signal, sessionBound: true,
  }),
  login: (credentials: Credentials, signal?: AbortSignal) => request('/users/login', decodeLogin, {
    method: 'POST', body: credentials, signal, sessionBound: true,
  }),
  me: (signal: AbortSignal) => request('/users/me', (value) => {
    if (!record(value)) throw new ApiError(0, 'The API returned an unexpected account response.')
    const user = decodeUser(value.user)
    if (user.status !== 'ACTIVE') {
      signOut('Sesiunea ta nu mai este validă. Autentifică-te din nou.')
      throw new ApiError(401, 'Unauthorized')
    }
    return user
  }, { signal, authenticated: true }),
  /** GET /health answers without touching the database. */
  health: (signal?: AbortSignal) => request('/health', (value) => {
    if (!record(value) || value.status !== 'ok') throw new ApiError(0, 'The API returned an unexpected health response.')
    return { status: 'ok' as const }
  }, { signal }),
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
}
