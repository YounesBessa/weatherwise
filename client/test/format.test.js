import { describe, it, expect } from 'vitest'
import { comfortLabel, isStale, lightLabel, placeLabel, timeAgo } from '../components/lib/format'
import { niceTicks } from '../components/LineChart'

describe('format helpers', () => {
  it('describes light levels in lux', () => {
    expect(lightLabel(0)).toBe('Dark')
    expect(lightLabel(50)).toBe('Dim')
    expect(lightLabel(450)).toBe('Bright')
    expect(lightLabel(undefined)).toBe('')
  })

  it('describes comfort', () => {
    expect(comfortLabel(21, 45)).toBe('Comfortable')
    expect(comfortLabel(16, 45)).toBe('Chilly')
    expect(comfortLabel(22, 75)).toBe('Humid')
  })

  it('formats relative times and staleness', () => {
    const now = new Date('2026-06-01T12:00:00Z')
    expect(timeAgo('2026-06-01T11:59:30Z', now)).toBe('just now')
    expect(timeAgo('2026-06-01T11:55:00Z', now)).toBe('5 min ago')
    expect(timeAgo('2026-06-01T09:00:00Z', now)).toBe('3 h ago')
    expect(isStale('2026-06-01T11:55:00Z', now)).toBe(false)
    expect(isStale('2026-06-01T11:00:00Z', now)).toBe(true)
  })

  it('builds the location label from the home settings', () => {
    expect(placeLabel({ city: 'Paris', country: 'France' })).toBe('Paris, France')
    expect(placeLabel({ city: '', country: '' })).toBe('')
  })

  it('computes round chart ticks', () => {
    expect(niceTicks(19.3, 22.8)).toEqual([19, 20, 21, 22, 23])
    expect(niceTicks(0, 640)).toEqual([0, 200, 400, 600, 800])
  })
})
