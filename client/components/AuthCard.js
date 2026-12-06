import { useEffect } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/router'
import logo from '../public/images/logo.png'
import { useLoadSession } from './lib/session'

// Card used by the sign-in and sign-up pages. Sends signed-in visitors to the dashboard.
export default function AuthCard({ title, subtitle, children, footer }) {
  const router = useRouter()
  const { user } = useLoadSession({ required: false })

  useEffect(() => {
    if (user) router.replace('/')
  }, [user, router])

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-2">
      <div className="hidden md:block">
        <Image src={logo} width={72} height={72} alt="" />
        <h1 className="mt-6 text-4xl font-semibold leading-tight">Your home&apos;s climate, <span className="text-accent">at a glance</span>.</h1>
        <p className="mt-4 max-w-md text-lg text-muted">
          A small sensor measures temperature, humidity and light every minute. WeatherWise shows them live and keeps the history.
        </p>
      </div>
      <div className="card mx-auto w-full max-w-md p-6 md:p-8">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
      </div>
    </div>
  )
}
