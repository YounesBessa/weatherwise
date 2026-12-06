import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import PublicLayout from '../components/PublicLayout'
import AuthCard from '../components/AuthCard'
import { userRegister } from '../action/auth'
import { error } from '../nextToast/toast'

function Register() {
  const router = useRouter()
  const [user, setUser] = useState({ userName: '', email: '', password: '', confirmPassword: '', acceptTerms: false })
  const [loading, setLoading] = useState(false)

  const set = (e) => setUser({ ...user, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (event) => {
    event.preventDefault()
    if (user.password !== user.confirmPassword) return error('The passwords do not match')
    setLoading(true)
    const { error: message } = await userRegister(user)
    if (message) {
      setLoading(false)
      return error(message)
    }
    router.push('/settings#devices')
  }

  return (
    <PublicLayout title="Create an account">
      <AuthCard
        title="Create an account"
        subtitle="Then add your sensor to start collecting readings."
        footer={<>Already have an account? <Link href="/login" className="font-medium text-accent underline-offset-4 hover:underline">Sign in</Link></>}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="field">Name
            <input className="input" name="userName" autoComplete="name" value={user.userName} onChange={set} required minLength={2} maxLength={40} />
          </label>
          <label className="field">Email
            <input className="input" type="email" name="email" autoComplete="email" value={user.email} onChange={set} required />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">Password
              <input className="input" type="password" name="password" autoComplete="new-password" minLength={8} value={user.password} onChange={set} required />
            </label>
            <label className="field">Confirm password
              <input className="input" type="password" name="confirmPassword" autoComplete="new-password" minLength={8} value={user.confirmPassword} onChange={set} required />
            </label>
          </div>
          <label className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" name="acceptTerms" checked={user.acceptTerms} onChange={set} required className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]" />
            <span>I accept the <Link href="/terms" className="text-lightText underline underline-offset-4" target="_blank">terms and conditions</Link></span>
          </label>
          <button className="btn btn-primary mt-2 w-full" disabled={loading}>{loading ? 'Creating your account…' : 'Create account'}</button>
        </form>
      </AuthCard>
    </PublicLayout>
  )
}

export default Register
