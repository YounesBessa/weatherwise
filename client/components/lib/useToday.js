import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}
const getSnapshot = () => new Date().toDateString()
const getServerSnapshot = () => null

// Today's date, read on the client only. Pages are prerendered at build time, so the
// date must not be computed during server rendering (null there and during hydration).
export function useToday() {
  const today = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return today ? new Date(today) : null
}
