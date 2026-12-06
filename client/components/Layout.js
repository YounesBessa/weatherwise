import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import 'react-toastify/dist/ReactToastify.css'
import { ToastContainer } from '../nextToast/tostify'
import Header from './Header'
import { navLinks } from './lib/data'
import { SessionProvider, useLoadSession } from './lib/session'

// Layout of the signed-in pages: header (with links on desktop), bottom tab bar on mobile.
// Redirects to /login when there is no session.
export default function Layout({ title, children }) {
  const router = useRouter()
  const session = useLoadSession()

  return (
    <SessionProvider value={session}>
      <Head>
        <title>{title ? `${title} · WeatherWise` : 'WeatherWise'}</title>
      </Head>
      <div className="min-h-screen pb-24 md:pb-10">
        <Header nav user={session.user} />
        <ToastContainer position="top-center" autoClose={3000} theme="dark" />
        <main className="mx-auto max-w-6xl px-4 pt-6 md:px-8 md:pt-8">
          {session.loading && <PageSkeleton />}
          {!session.loading && session.error && (
            <div className="card mx-auto mt-10 max-w-md text-center">
              <p className="font-semibold">Can&apos;t load your account</p>
              <p className="mt-1 text-sm text-muted">{session.error}</p>
              <button className="btn btn-ghost mt-4" onClick={() => router.reload()}>Retry</button>
            </div>
          )}
          {!session.loading && session.user && children}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bgBlack/95 backdrop-blur md:hidden" aria-label="Main">
          <div className="mx-auto flex h-[72px] max-w-md items-center justify-around px-6">
            {navLinks.map((link) => {
              const active = router.pathname === link.link
              return (
                <Link
                  key={link.key}
                  href={link.link}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center gap-0.5 text-xs font-medium transition ${active ? 'text-accent' : 'text-muted'}`}
                >
                  <span className={`text-[26px] transition ${active ? 'scale-110' : ''}`}>{link.icon}</span>
                  {link.name}
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </SessionProvider>
  )
}

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Loading">
      <div className="h-8 w-48 rounded-lg bg-card" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-2xl bg-card" />)}
      </div>
      <div className="h-72 rounded-2xl bg-card" />
    </div>
  )
}
