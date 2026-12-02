import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { handleAdminError } from '../../auth/adminAccess'
import type { WebsiteCampaign } from '../../lib/websiteCampaign'
import { formatByteSize, formatCount } from '../../lib/format'

type Props = { file: WebsiteCampaign['file'], revision: number }

function LoadedCampaignVideo({ file, revision }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const download = useRef<HTMLAnchorElement>(null)
  const [unplayable, setUnplayable] = useState(false)
  const content = useQuery({
    queryKey: ['website-campaign-video', revision, file.id],
    queryFn: async ({ signal }) => {
      try { return await api.websiteCampaignVideo(file.id, signal) }
      catch (cause) { await handleAdminError(cause, revision); throw cause }
    },
    retry: false, gcTime: 0, staleTime: Infinity,
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  })
  useEffect(() => {
    if (!content.data) return
    const url = URL.createObjectURL(content.data)
    const media = video.current
    const link = download.current
    if (media) media.src = url
    if (link) link.href = url
    return () => { media?.removeAttribute('src'); link?.removeAttribute('href'); URL.revokeObjectURL(url) }
  }, [content.data, unplayable])

  return <>
    <div className="website-campaign-video-frame">
      {content.data && !unplayable ? <video ref={video} controls muted playsInline preload="metadata" aria-label={'Preview: ' + file.originalName} onError={() => setUnplayable(true)} onLoadedMetadata={(event) => { const media = event.currentTarget; if (Number.isFinite(media.duration) && media.duration > 0) media.currentTime = Math.min(0.1, media.duration / 2) }} /> : <div className="website-campaign-video-placeholder"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="6" width="26" height="20" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="m13 11 8 5-8 5z" fill="currentColor" /></svg><p role={content.isError ? 'alert' : 'status'}>{content.isError ? errorMessage(content.error) : unplayable ? 'Browserul nu poate reda acest format.' : 'Se încarcă preview-ul…'}</p>{content.isError && <button type="button" onClick={() => void content.refetch()}>Reîncearcă</button>}</div>}
    </div>
    <div className="website-campaign-media-caption"><span title={file.originalName}>{file.originalName}</span>{content.data && <a ref={download} download={file.originalName}>Descarcă</a>}</div>
    <dl className="website-campaign-media-values">
      <div><dt>Durată</dt><dd>{file.durationSeconds === null ? 'Nedisponibilă' : formatCount(Math.ceil(file.durationSeconds)) + ' secunde'}</dd></div>
      <div><dt>Dimensiune</dt><dd>{formatByteSize(file.size)}</dd></div>
      <div><dt>Preview optimizat</dt><dd>{file.preview?.status === 'READY' && file.preview.size !== null ? formatByteSize(file.preview.size) : file.preview?.status === 'FAILED' ? 'Optimizare eșuată' : file.preview ? 'În pregătire' : 'Negenerat'}</dd></div>
    </dl>
  </>
}

export default function WebsiteCampaignVideo({ file, revision }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const node = container.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  // Only visible media holds an authenticated download and its object URL in memory.
  return <div ref={container} className="website-campaign-media">{visible ? <LoadedCampaignVideo file={file} revision={revision} /> : <div className="website-campaign-video-frame" />}</div>
}
