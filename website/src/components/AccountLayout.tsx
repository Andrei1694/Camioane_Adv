import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import SiteFooter from './SiteFooter'
import { useSession } from '../auth/session'
import '../App.css'
import './AccountLayout.css'

export default function AccountLayout({ title, children, compact = false }: {
  title: string, children: ReactNode, compact?: boolean,
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const notice = useSession((state) => state.notice)

  useEffect(() => {
    heading.current?.focus()
    document.title = title + ' · Camioane App'
  }, [title])

  return (
    <div className="account-layout">
      <main id="main" className={'account-main' + (compact ? ' account-main-compact' : '')}>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {notice && <p className="account-notice" role="status">{notice}</p>}
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
