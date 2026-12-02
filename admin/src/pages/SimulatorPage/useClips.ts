import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { useSession } from '../../auth/session'
import { api, ApiError, errorMessage } from '../../lib/api'
import type { StoredFile } from '../../lib/file'
import { findFile } from '../../lib/findFile'
import type { PlaybackItem } from '../../lib/useDisplayPlayback'

export interface Clip {
  id: string
  file?: StoredFile
  blob?: Blob
  error: string
  loading: boolean
  /** Missing when trying again can't help. */
  retry?: () => void
}

// Structural sharing keeps the result's identity while its entries are the same objects.
function pickResults<T>(results: UseQueryResult<T>[]) {
  return results.map(({ data, error, isFetching, refetch }) => ({ data, error, isFetching, refetch }))
}

/** The simulator's list: Files videos held in memory, because the API has no range playback. */
export function useClips(initialId?: string) {
  const revision = useSession((state) => state.revision)
  const queryClient = useQueryClient()
  const [ids, setIds] = useState(() => initialId ? [initialId] : [])

  const files = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['file', revision, id],
      queryFn: ({ signal }: { signal: AbortSignal }) => findFile(queryClient, revision, id, signal),
      staleTime: Infinity,
      refetchOnWindowFocus: false,
    })),
    combine: pickResults<StoredFile>,
  })
  const contents = useQueries({
    queries: ids.map((id, index) => {
      const file = files[index]?.data
      return {
        queryKey: ['file-content', revision, id],
        queryFn: ({ signal }: { signal: AbortSignal }) => {
          if (!file) throw new ApiError(404, 'Fișierul nu a fost găsit')
          return api.downloadFile(file, signal)
        },
        enabled: file?.mimeType === 'video/mp4',
        gcTime: 0,
        staleTime: Infinity,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      }
    }),
    combine: pickResults<Blob>,
  })

  const clips = useMemo(() => ids.map((id, index): Clip => {
    const file = files[index]
    const content = contents[index]
    const failure = file?.error ?? content?.error
    const unsupported = file?.data && file.data.mimeType !== 'video/mp4'
    const missing = failure instanceof ApiError && failure.status === 404
    return {
      id, file: file?.data, blob: content?.data,
      error: unsupported ? 'Pot fi redate doar videoclipuri MP4.'
        : missing ? 'Fișierul nu mai apare în Fișiere sau linkul este incorect.'
        : failure ? errorMessage(failure) : '',
      loading: !!file?.isFetching || !!content?.isFetching,
      retry: failure && !missing ? () => { void (file?.error ? file.refetch() : content?.refetch()) } : undefined,
    }
  }), [ids, files, contents])

  // Only notify the player when the playable list changes.
  const ready = clips.flatMap(({ id, file, blob }): PlaybackItem[] => file && blob ? [{ id, name: file.originalName, blob }] : [])
  const [items, setItems] = useState(ready)
  if (items.length !== ready.length || items.some((item, index) => item.id !== ready[index].id || item.blob !== ready[index].blob)) setItems(ready)

  function add(file: StoredFile) {
    queryClient.setQueryData(['file', revision, file.id], file)
    setIds((current) => current.includes(file.id) ? current : [...current, file.id])
  }
  function remove(id: string) { setIds((current) => current.filter((other) => other !== id)) }
  function move(from: number, to: number) {
    setIds((current) => {
      if (current[from] === undefined || current[to] === undefined) return current
      const next = [...current]
      next.splice(to, 0, next.splice(from, 1)[0])
      return next
    })
  }

  return { clips, items, add, remove, move }
}
