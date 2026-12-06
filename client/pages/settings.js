import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { AiOutlineCopy, AiOutlineDelete, AiOutlineReload } from 'react-icons/ai'
import Layout from '../components/Layout'
import { useSession } from '../components/lib/session'
import { isStale, timeAgo } from '../components/lib/format'
import { useToday } from '../components/lib/useToday'
import { addDevice, listDevices, removeDevice, rotateDeviceKey, updateHome, updatePassword, updateProfile } from '../action/user'
import { userLogout } from '../action/auth'
import { error, successAlert } from '../nextToast/toast'

const TIMEZONES = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['Europe/Paris', 'UTC']

function Section({ id, title, description, children }) {
  return (
    <section id={id} className="card scroll-mt-24">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

// Wraps a form submit: disables the button while saving and shows a toast.
function useSave(action, onSuccess) {
  const [saving, setSaving] = useState(false)
  const run = async (event) => {
    event.preventDefault()
    setSaving(true)
    const { data, error: message } = await action()
    setSaving(false)
    if (message) return error(message)
    successAlert(data)
    onSuccess?.(data)
  }
  return [saving, run]
}

function AccountForm() {
  const { user, demo, update } = useSession()
  const [form, setForm] = useState({ userName: user.userName, email: user.email })
  const [saving, save] = useSave(() => updateProfile(form), (data) => update({ user: data.user }))
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <label className="field">Name
        <input className="input" value={form.userName} onChange={(e) => setForm({ ...form, userName: e.target.value })} required minLength={2} maxLength={40} />
      </label>
      <label className="field">Email
        <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required disabled={demo} />
      </label>
      <div className="sm:col-span-2">
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
      </div>
    </form>
  )
}

function PasswordForm() {
  const { demo } = useSession()
  const empty = { password: '', newPassword: '' }
  const [form, setForm] = useState(empty)
  const [saving, save] = useSave(() => updatePassword(form), () => setForm(empty))
  if (demo) return <p className="text-sm text-muted">Password changes are disabled for the demo account.</p>
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <label className="field">Current password
        <input className="input" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
      </label>
      <label className="field">New password
        <input className="input" type="password" autoComplete="new-password" minLength={8} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
      </label>
      <div className="sm:col-span-2">
        <button className="btn btn-ghost" disabled={saving}>{saving ? 'Saving…' : 'Change password'}</button>
      </div>
    </form>
  )
}

function HomeForm() {
  const { home, update } = useSession()
  const [form, setForm] = useState({ name: home.name, city: home.city, country: home.country, timezone: home.timezone })
  const [saving, save] = useSave(() => updateHome(form), (data) => update({ home: data.home }))
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <label className="field">Home name
        <input className="input" value={form.name} onChange={set('name')} maxLength={60} placeholder="My home" />
      </label>
      <label className="field">Time zone
        <select className="input" value={form.timezone} onChange={set('timezone')}>
          {(TIMEZONES.includes(form.timezone) ? TIMEZONES : [form.timezone, ...TIMEZONES]).map((tz) => <option key={tz} value={tz}>{tz}</option>)}
        </select>
      </label>
      <label className="field">City
        <input className="input" value={form.city} onChange={set('city')} maxLength={80} placeholder="e.g. Lyon" />
      </label>
      <label className="field">Country
        <input className="input" value={form.country} onChange={set('country')} maxLength={80} placeholder="e.g. France" />
      </label>
      <div className="sm:col-span-2">
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save home'}</button>
      </div>
    </form>
  )
}

function NewKey({ apiKey, onClose }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey)
      successAlert('Key copied')
    } catch {
      error('Copy failed, select the key and copy it by hand')
    }
  }
  return (
    <div role="status" className="mb-4 rounded-xl border border-accent/40 bg-accent/5 p-4">
      <p className="text-sm font-semibold text-accent">Copy this key now: it won&apos;t be shown again.</p>
      <p className="mt-1 text-xs text-muted">Put it in the firmware&apos;s config.h as DEVICE_API_KEY, or give it to the simulator in the DEVICE_API_KEY variable.</p>
      <div className="mt-3 flex gap-2">
        <code className="input flex items-center overflow-x-auto whitespace-nowrap font-mono text-sm">{apiKey}</code>
        <button type="button" className="btn btn-ghost px-3" onClick={copy} aria-label="Copy key"><AiOutlineCopy /></button>
      </div>
      <button type="button" className="mt-3 text-sm text-muted underline" onClick={onClose}>Done</button>
    </div>
  )
}

function Devices() {
  const { demo } = useSession()
  const now = useToday()
  const [devices, setDevices] = useState(null)
  const [name, setName] = useState('')
  const [newKey, setNewKey] = useState(null)

  const refresh = async () => {
    const { data, error: message } = await listDevices()
    if (message) return error(message)
    setDevices(data.data)
  }

  useEffect(() => {
    let active = true
    listDevices().then(({ data, error: message }) => {
      if (!active) return
      if (message) error(message)
      setDevices(data?.data || [])
    })
    return () => { active = false }
  }, [])

  const [adding, add] = useSave(() => addDevice(name), (data) => {
    setName('')
    setNewKey(data.apiKey)
    refresh()
  })

  const rotate = async (device) => {
    if (!window.confirm(`Generate a new key for "${device.name}"? The current key will stop working.`)) return
    const { data, error: message } = await rotateDeviceKey(device.id)
    if (message) return error(message)
    setNewKey(data.apiKey)
    refresh()
  }

  const remove = async (device) => {
    if (!window.confirm(`Remove "${device.name}"? Its past readings stay in your history.`)) return
    const { data, error: message } = await removeDevice(device.id)
    if (message) return error(message)
    successAlert(data)
    refresh()
  }

  return (
    <div>
      {newKey && <NewKey apiKey={newKey} onClose={() => setNewKey(null)} />}
      {devices === null ? (
        <div className="h-16 animate-pulse rounded-xl bg-bgBlack" />
      ) : devices.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">No device yet. Add one to get its key.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {devices.map((device) => {
            const online = now && !isStale(device.lastSeenAt, now)
            return (
              <li key={device.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-accent' : 'bg-muted/50'}`} title={online ? 'Online' : 'Offline'} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{device.name}</p>
                  <p className="text-xs text-muted">
                    Key <code>{device.keyPrefix}…</code> · {device.lastSeenAt ? `last reading ${timeAgo(device.lastSeenAt, now || undefined)}` : 'no reading yet'}
                  </p>
                </div>
                {!demo && (
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-ghost h-9 px-3" onClick={() => rotate(device)} title="New key"><AiOutlineReload /><span className="sr-only sm:not-sr-only">New key</span></button>
                    <button type="button" className="btn btn-danger h-9 px-3" onClick={() => remove(device)} title="Remove"><AiOutlineDelete /><span className="sr-only sm:not-sr-only">Remove</span></button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <form onSubmit={add} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input className="input" placeholder="Device name, e.g. Bedroom sensor" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} aria-label="Device name" />
        <button className="btn btn-primary shrink-0" disabled={adding}>{adding ? 'Adding…' : 'Add device'}</button>
      </form>
    </div>
  )
}

function Settings() {
  return (
    <Layout title="Settings">
      <SettingsContent />
    </Layout>
  )
}

function SettingsContent() {
  const router = useRouter()
  const { demo } = useSession()

  const logOut = async () => {
    await userLogout()
    router.push('/login')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold md:text-3xl">Settings</h1>
        {demo && <p className="mt-1 text-sm text-muted">Demo account: data is reset every night.</p>}
      </div>
      <Section title="Account"><AccountForm /></Section>
      <Section title="Password"><PasswordForm /></Section>
      <Section id="home" title="Home" description="The city is shown on the dashboard. The time zone decides how readings are grouped into days.">
        <HomeForm />
      </Section>
      <Section id="devices" title="Devices" description="Each sensor sends its readings with its own key (x-api-key header).">
        <Devices />
      </Section>
      <div className="flex justify-end">
        <button type="button" className="btn btn-danger" onClick={logOut}>Sign out</button>
      </div>
    </div>
  )
}

export default Settings
