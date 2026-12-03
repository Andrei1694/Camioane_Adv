import { useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createRootRoute, createRoute, createRouter, Link, Navigate, Outlet, RouterProvider, useLocation } from '@tanstack/react-router'
import App from './App'
import PlusCampaignPage from './pages/NewCampaignPage/PlusCampaignPage'
import PremiumPage from './pages/PremiumPage/PremiumPage'
import SiteHeader from './components/SiteHeader'
import { LanguageProvider } from './i18n/Language'
import { useLanguage } from './i18n/context'
import NewCampaignPage from './pages/NewCampaignPage/NewCampaignPage'
import InformationPage from './pages/InformationPage/InformationPage'
import AccountLayout from './components/AccountLayout'
import AccountPage from './pages/AccountPage/AccountPage'
import { accountSearch } from './pages/AccountPage/accountData'
import DemoMapHeroPage from './pages/DemoMapHeroPage/DemoMapHeroPage'
import LoginPage from './pages/LoginPage/LoginPage'
import { startSessionSync, useSession } from './auth/session'
import { queryClient } from './lib/queryClient'

function RootLayout() {
  const { copy } = useLanguage()
  const revision = useSession((state) => state.revision)
  const path = useLocation({ select: (location) => location.pathname })
  const isWizard = path === '/campanie-noua' || path === '/campanie-plus'
  useEffect(startSessionSync, [])
  return <><a className="skip-link" href="#main">{copy.skip}</a><SiteHeader /><Outlet key={isWizard ? 'campaign-wizard' : revision} /></>
}

function LandingPage() {
  useEffect(() => { document.title = 'Camioane App · Publicitate pe mașini cu ecrane LED' }, [])
  return <App />
}

function IndexRedirect() {
  const hash = useLocation({ select: (location) => location.hash })
  return <Navigate to="/" hash={hash} replace />
}

function NotFound() {
  return (
    <AccountLayout title="Pagina nu a fost găsită" compact>
      <p className="account-lead">Adresa accesată nu corespunde unei pagini disponibile.</p>
      <div className="account-actions"><Link className="button" to="/">Înapoi la pagina principală</Link></div>
    </AccountLayout>
  )
}

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFound })
const landingRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: LandingPage })
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/index.html', component: IndexRedirect })
const loginRoute = createRoute({ getParentRoute: () => rootRoute, path: '/login', component: LoginPage })
const accountRoute = createRoute({ getParentRoute: () => rootRoute, path: '/account', validateSearch: accountSearch, component: AccountPage })
const demoMapHeroRoute = createRoute({ getParentRoute: () => rootRoute, path: '/demo-map-hero', component: DemoMapHeroPage })
const contactRoute = createRoute({ getParentRoute: () => rootRoute, path: '/contact', component: function ContactPage() { return <InformationPage page={0} /> } })
const termsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/terms', component: function TermsPage() { return <InformationPage page={1} /> } })
const privacyRoute = createRoute({ getParentRoute: () => rootRoute, path: '/privacy', component: function PrivacyPage() { return <InformationPage page={2} /> } })
const cookiesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/cookies', component: function CookiesPage() { return <InformationPage page={3} /> } })
const newCampaignRoute = createRoute({ getParentRoute: () => rootRoute, path: '/campanie-noua', component: NewCampaignPage })
const premiumRoute = createRoute({ getParentRoute: () => rootRoute, path: '/premium', component: PremiumPage })
const plusRoute = createRoute({ getParentRoute: () => rootRoute, path: '/campanie-plus', component: PlusCampaignPage })
const router = createRouter({
  routeTree: rootRoute.addChildren([landingRoute, indexRoute, loginRoute, accountRoute, demoMapHeroRoute, contactRoute, termsRoute, privacyRoute, cookiesRoute, newCampaignRoute, premiumRoute, plusRoute]),
  trailingSlash: 'never',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

export default function WebsiteRouter() {
  return <LanguageProvider><QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider></LanguageProvider>
}
