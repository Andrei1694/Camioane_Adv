import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { useSession } from '../../auth/session'
import { handleAdminError } from '../../auth/adminAccess'
import { formatCount } from '../../lib/format'
import WebsiteCampaignCard from './WebsiteCampaignCard'
import './WebsiteCampaigns.css'

export default function WebsiteCampaigns() {
  const revision = useSession((state) => state.revision)
  const [offset, setOffset] = useState(0)
  const rows = useQuery({
    queryKey: ['website-campaigns', revision, offset],
    queryFn: async ({ signal }) => {
      try { return await api.websiteCampaigns(offset, signal) }
      catch (cause) { await handleAdminError(cause, revision); throw cause }
    }, retry: false, gcTime: 0,
  })
  return <section className="website-campaigns" aria-labelledby="website-campaigns-heading" aria-busy={rows.isFetching}>
    <header className="website-campaigns-heading"><div><h2 id="website-campaigns-heading">Cereri primite de pe website</h2><p>Materialele și configurațiile trimise de clienți, pregătite pentru verificare.</p></div>{rows.data && <span className="website-campaigns-count">{formatCount(rows.data.total)} {rows.data.total === 1 ? 'cerere' : 'cereri'}</span>}</header>
    {rows.isPending ? <p className="website-campaigns-empty" role="status">Se încarcă cererile…</p> : rows.isError ? <div className="request-error" role="alert">{errorMessage(rows.error)} <button type="button" onClick={() => void rows.refetch()}>Reîncearcă</button></div> : <>
      {!rows.data.total && <div className="website-campaigns-empty"><h3>Nicio cerere primită încă</h3><p>Campaniile confirmate pe website vor apărea aici, împreună cu videoclipul și datele clientului.</p></div>}
      <div className="website-campaigns-list">{rows.data.campaigns.map((campaign) => <WebsiteCampaignCard key={campaign.id} campaign={campaign} revision={revision} />)}</div>
      {rows.data.total > 20 && <nav className="pagination" aria-label="Pagini cu cereri de pe website"><span>{formatCount(offset + 1)}–{formatCount(Math.min(offset + 20, rows.data.total))} din {formatCount(rows.data.total)}</span><div className="pagination-buttons"><button type="button" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - 20))}>Anterior</button><button type="button" disabled={offset + 20 >= rows.data.total} onClick={() => setOffset(offset + 20)}>Următor</button></div></nav>}
    </>}
  </section>
}
