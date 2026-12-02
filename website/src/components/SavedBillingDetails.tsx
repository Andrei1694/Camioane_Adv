import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '../i18n/context'
import { api } from '../lib/api'
import { billingProfilesKey } from '../lib/billing'
import { useSession } from '../auth/session'

export default function SavedBillingDetails({ userId }: { userId: string }) {
  const { language } = useLanguage()
  const ro = language === 'ro'
  const revision = useSession((state) => state.revision)
  const profiles = useQuery({ queryKey: billingProfilesKey(revision, userId), queryFn: ({ signal }) => api.billingProfiles(userId, signal), retry: false, gcTime: 0 })
  return <section className="saved-billing" aria-labelledby="saved-billing-title">
    <h2 id="saved-billing-title">{ro ? 'Date de facturare salvate' : 'Saved billing details'}</h2>
    {profiles.isPending ? <p role="status">{ro ? 'Se încarcă…' : 'Loading…'}</p> : profiles.isError ? <><p role="alert">{ro ? 'Datele de facturare nu au putut fi încărcate.' : 'Billing details could not be loaded.'}</p><button className="button" onClick={() => void profiles.refetch()}>{ro ? 'Reîncearcă' : 'Retry'}</button></> : <>
      {profiles.data.map((fields) => <article key={fields.id}><h3>{fields.type === 'individual' ? (ro ? 'Persoană fizică' : 'Individual') : (ro ? 'Persoană juridică' : 'Company')}</h3><dl className="account-details"><div><dt>{ro ? 'Nume / denumire' : 'Name / company'}</dt><dd>{fields.name}</dd></div>{fields.cui && <div><dt>CUI</dt><dd>{fields.cui}</dd></div>}<div><dt>{ro ? 'Adresă' : 'Address'}</dt><dd>{fields.address}</dd></div><div><dt>Email</dt><dd>{fields.email}</dd></div>{fields.phone && <div><dt>{ro ? 'Telefon' : 'Phone'}</dt><dd>{fields.phone}</dd></div>}</dl></article>)}
      {!profiles.data.length && <p>{ro ? 'Nu ai salvat încă date de facturare. Le poți completa în procesul de creare a campaniei.' : 'No billing details saved yet. You can enter them when creating a campaign.'}</p>}
    </>}
  </section>
}
