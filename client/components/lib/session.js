import { createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { getSession } from '../../action/auth'

const SessionContext = createContext(null)

// Loads the signed-in user and home from the API (GET /me) and redirects to /login when
// signed out. The session itself is the httpOnly cookie, invisible to this code.
export function useLoadSession({ required = true } = {}) {
  const router = useRouter()
  const [state, setState] = useState({ loading: true, user: null, home: null, demo: false, error: null })

  useEffect(() => {
    let cancelled = false
    getSession().then(({ data, error, status }) => {
      if (cancelled) return
      if (data) {
        setState({ loading: false, user: data.user, home: data.home, demo: data.demo, error: null })
      } else if (status === 401) {
        setState({ loading: false, user: null, home: null, demo: false, error: null })
        if (required) router.replace('/login')
      } else {
        setState({ loading: false, user: null, home: null, demo: false, error })
      }
    })
    return () => { cancelled = true }
  }, [required, router])

  const update = (fields) => setState((s) => ({ ...s, ...fields }))
  return { ...state, update }
}

export const SessionProvider = SessionContext.Provider

export function useSession() {
  return useContext(SessionContext)
}
