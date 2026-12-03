import { fromBlob } from '../features/screen/videoFiles.web'

export interface TransferOptions {
  signal: AbortSignal
  headers: Record<string, string>
  onProgress?: (fraction: number) => void
}
export async function downloadVideo(url: string, name: string, options: TransferOptions) {
  const response = await fetch(url, { headers: options.headers, signal: options.signal, credentials: 'omit', redirect: 'error' })
  if (!response.ok) return { status: response.status, body: await response.json().catch(() => undefined), video: undefined }
  const blob = await response.blob()
  options.signal.throwIfAborted()
  options.onProgress?.(1)
  return { status: response.status, body: undefined, video: fromBlob(blob, name) }
}
