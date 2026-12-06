import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import PublicLayout from '../components/PublicLayout'
import AuthCard from '../components/AuthCard'
import { userLogin } from '../action/auth'
import { error } from '../nextToast/toast'

// Shown on the public demo (NEXT_PUBLIC_DEMO=1).
const DEMO = process.env.NEXT_PUBLIC_DEMO === '1'
const DEMO_ACCOUNT = { email: 'demo@example.com', password: 'demo-password' }

function Login() {
  const router = useRouter()
  const [user, setUser] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const set = (e) => setUser({ ...user, [e.target.name]: e.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    const { error: message } = await userLogin(user)
    if (message) {
      setLoading(false)
      return error(message)
    }
    router.push('/')
  }

  return (
    <PublicLayout title="Sign in">
      <AuthCard
        title="Sign in"
        subtitle="Welcome back! Check on your home."
        footer={<>New to WeatherWise? <Link href="/register" className="font-medium text-accent underline-offset-4 hover:underline">Create an account</Link></>}
      >
        {DEMO && (
          <div className="mb-5 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
            <p className="font-medium text-accent">Try the demo</p>
            <p className="mt-1 text-muted">{DEMO_ACCOUNT.email} / {DEMO_ACCOUNT.password}</p>
            <button type="button" className="mt-2 font-medium text-lightText underline underline-offset-4" onClick={() => setUser(DEMO_ACCOUNT)}>
              Fill in the demo account
            </button>
          </div>
        )}
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="field">Email
            <input className="input" type="email" name="email" autoComplete="email" value={user.email} onChange={set} required placeholder="you@example.com" />
          </label>
          <label className="field">Password
            <input className="input" type="password" name="password" autoComplete="current-password" value={user.password} onChange={set} required />
          </label>
          <button className="btn btn-primary mt-2 w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </AuthCard>
    </PublicLayout>
  )
}

export default Login
