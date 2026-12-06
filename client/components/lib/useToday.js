import { useSyncExternalStore } from 'react'

// Re-render every 30 s so "x min ago" labels and the greeting stay current.
const subscribe = (callback) => {
  const timer = setInterval(callback, 30 * 1000)
  return () => clearInterval(timer)
}
const getSnapshot = () => Math.floor(Date.now() / 60000)
const getServerSnapshot = () => null

// The current time (to the minute), read on the client only. Pages are prerendered at
// build time, so it is null during server rendering and hydration.
export function useToday() {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return minute === null ? null : new Date(minute * 60000)
}
