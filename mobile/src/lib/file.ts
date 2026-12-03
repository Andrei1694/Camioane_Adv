export interface StoredFile {
  id: string
  ownerId: string | null
  originalName: string
  mimeType: string
  size: number
  createdAt: string
  downloadUrl: string
}
export interface FilePage { files: StoredFile[]; total: number }

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`
  return (bytes / 1048576).toLocaleString('ro', { maximumFractionDigits: 1 }) + ' MB'
}
