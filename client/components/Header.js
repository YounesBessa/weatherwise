import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/router'
import logo from '../public/images/logo.png'
import { desktopLinks } from './lib/data'

function Header({ nav = false, user }) {
  const router = useRouter()

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bgBlack/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image width={30} height={30} src={logo} alt="" />
          <span className="text-lg font-semibold tracking-wide">WeatherWise</span>
        </Link>
        {nav && (
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {desktopLinks.map((link) => {
              const active = router.pathname === link.link
              return (
                <Link
                  key={link.key}
                  href={link.link}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? 'bg-card text-accent' : 'text-muted hover:text-lightText'}`}
                >
                  <span className="text-lg">{link.icon}</span>
                  {link.name}
                </Link>
              )
            })}
            {user && (
              <span className="ml-3 flex h-9 w-9 items-center justify-center rounded-full bg-accentDark text-sm font-semibold uppercase text-accent" title={user.userName}>
                {user.userName?.[0]}
              </span>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}

export default Header
