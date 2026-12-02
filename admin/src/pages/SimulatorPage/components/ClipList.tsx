import { Link } from '@tanstack/react-router'
import { formatByteSize } from '../../../lib/format'
import type { Clip } from '../useClips'

export default function ClipList({ clips, currentId, onMove, onRemove }: {
  clips: Clip[]
  currentId?: string
  onMove: (from: number, to: number) => void
  onRemove: (id: string) => void
}) {
  if (!clips.length) return <p className="empty-state">Niciun videoclip adăugat. Apasă „Adaugă din Fișiere” și alege un MP4. Dacă nu este acolo, încarcă-l mai întâi în <Link to="/files">Fișiere</Link>.</p>
  return <ol className="simulator-clips" aria-label="Ordinea videoclipurilor">
    {clips.map((clip, index) => {
      const name = clip.file?.originalName ?? 'Videoclip'
      return <li key={clip.id} aria-current={currentId === clip.id ? 'true' : undefined}>
        <span className="simulator-clip-number num" aria-hidden="true">{index + 1}</span>
        <div className="simulator-clip-details">
          <strong>{name}</strong>
          <p className="simulator-note">
            {clip.file && <span className="num">{formatByteSize(clip.file.size)}</span>}
            {clip.loading ? `${clip.file ? ' · ' : ''}Se descarcă…` : currentId === clip.id ? ' · Curent' : ''}
          </p>
          {clip.error && !clip.loading && <div className="simulator-actions request-error" role="alert">
            <p>{clip.error}</p>
            {clip.retry && <button type="button" className="ghost-button" onClick={clip.retry}>Reîncearcă</button>}
          </div>}
        </div>
        <div className="simulator-actions">
          <button type="button" className="ghost-button" disabled={index === 0} onClick={() => onMove(index, index - 1)}>
            ↑ Sus<span className="sr-only"> {name}</span>
          </button>
          <button type="button" className="ghost-button" disabled={index === clips.length - 1} onClick={() => onMove(index, index + 1)}>
            ↓ Jos<span className="sr-only"> {name}</span>
          </button>
          <button type="button" className="text-button danger" onClick={() => onRemove(clip.id)}>
            Elimină<span className="sr-only"> {name}</span>
          </button>
        </div>
      </li>
    })}
  </ol>
}
