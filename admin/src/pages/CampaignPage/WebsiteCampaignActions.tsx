import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, errorMessage } from '../../lib/api'
import type { WebsiteCampaign, WebsiteCampaignAction } from '../../lib/websiteCampaign'
import { handleAdminError } from '../../auth/adminAccess'
import { useSession } from '../../auth/session'
import DeleteConfirmationDialog from '../../components/DeleteConfirmationDialog'

export default function WebsiteCampaignActions({ campaign, revision }: { campaign: WebsiteCampaign, revision: number }) {
  const client = useQueryClient()
  const removeButton = useRef<HTMLButtonElement>(null)
  const [deletingVersion, setDeletingVersion] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const update = useMutation({
    mutationFn: ({ status, version }: { status: WebsiteCampaignAction, version: number }) => api.updateWebsiteCampaignStatus(campaign.id, status, version),
    onSuccess: (saved) => {
      if (useSession.getState().revision !== revision) return
      client.setQueriesData<{ campaigns: WebsiteCampaign[], total: number }>({ queryKey: ['website-campaigns', revision] }, previous => previous
        ? { ...previous, campaigns: previous.campaigns.map(item => item.id === saved.id ? saved : item) } : previous)
      void client.invalidateQueries({ queryKey: ['website-campaigns', revision] })
      if (saved.status === 'APPROVED') void client.invalidateQueries({ queryKey: ['files', revision] })
      setError('')
      setDeletingVersion(null)
      removeButton.current?.focus()
    },
    onError: async (cause) => {
      await handleAdminError(cause, revision)
      if (useSession.getState().revision !== revision) return
      const stale = cause instanceof ApiError && cause.status === 409
      setConflict(stale)
      setError(stale ? 'Campania a fost modificată între timp. Reîncarcă datele înainte de a continua.' : errorMessage(cause))
    },
  })
  function change(status: WebsiteCampaignAction, version = campaign.version) {
    if (update.isPending || conflict) return
    setError('')
    update.mutate({ status, version })
  }
  function closeDelete() {
    if (update.isPending) return
    setDeletingVersion(null)
    removeButton.current?.focus()
  }
  async function reload() {
    try {
      await client.invalidateQueries({ queryKey: ['website-campaigns', revision] }, { throwOnError: true })
      if (useSession.getState().revision !== revision) return
      setError('')
      setConflict(false)
    } catch (cause) {
      await handleAdminError(cause, revision)
      if (useSession.getState().revision === revision) setError(errorMessage(cause))
    }
  }
  return <>
    <div className="website-campaign-actions" aria-label="Acțiuni campanie" aria-busy={update.isPending}>
      <button type="button" className="is-approve" disabled={update.isPending || conflict || campaign.status === 'APPROVED'} onClick={() => change('APPROVED')}>Aprobă</button>
      <button type="button" className="is-reject" disabled={update.isPending || conflict || campaign.status === 'REJECTED'} onClick={() => change('REJECTED')}>Respinge</button>
      <button ref={removeButton} type="button" className="is-delete" disabled={update.isPending || conflict || campaign.status === 'DELETED'} onClick={() => { setError(''); setDeletingVersion(campaign.version) }}>Șterge</button>
    </div>
    {error && deletingVersion === null && <p className="website-campaign-action-error" role="alert">{error}</p>}
    {conflict && deletingVersion === null && <button type="button" onClick={() => void reload()}>Reîncarcă datele</button>}
    {deletingVersion !== null && <DeleteConfirmationDialog title="Ștergi campania din fluxul de lucru?" description={'Campania „' + campaign.name + '” va primi statusul Ștearsă. Datele și fișierele rămân în istoric. Plata și creditul nu se modifică.'} deleteLabel="Marchează Ștearsă" pending={update.isPending} error={error} missing={conflict} onCancel={closeDelete} onDelete={() => change('DELETED', deletingVersion)} />}
  </>
}
