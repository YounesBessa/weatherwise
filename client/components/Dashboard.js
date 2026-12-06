import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { CiTempHigh } from 'react-icons/ci'
import { WiHumidity } from 'react-icons/wi'
import { TiWeatherPartlySunny } from 'react-icons/ti'
import { HiOutlineMapPin } from 'react-icons/hi2'
import { MdSensors } from 'react-icons/md'
import { currentWeather, dailyHistory, recentReadings } from '../action/weather'
import { useSession } from './lib/session'
import { useToday } from './lib/useToday'
import { comfortLabel, formatNumber, isStale, lightLabel, placeLabel, timeAgo } from './lib/format'
import LineChart from './LineChart'

export const METRICS = {
  temperature: { label: 'Temperature', short: 'Temp.', unit: '°C', digits: 1, color: 'var(--color-temp)', icon: <CiTempHigh /> },
  humidity: { label: 'Humidity', short: 'Humidity', unit: '%', digits: 0, color: 'var(--color-humidity)', icon: <WiHumidity /> },
  lighting: { label: 'Light', short: 'Light', unit: 'lx', digits: 0, color: 'var(--color-light)', icon: <TiWeatherPartlySunny /> },
}

const REFRESH_MS = 60 * 1000

const greeting = (date) => {
  const hour = date?.getHours() ?? 12
  if (hour < 5 || hour >= 18) return 'Good evening'
  if (hour < 12) return 'Good morning'
  return 'Good afternoon'
}

// Times are shown in the home's time zone (the sensor's), not the browser's.
const hourLabel = (timeZone) => (ms, long) =>
  new Date(ms).toLocaleString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', ...(long ? { weekday: 'short' } : {}) })

export default function Dashboard() {
  const { user, home } = useSession()
  const now = useToday()
  const [state, setState] = useState({ loading: true, error: null, reading: null, device: null, series: [], today: null })
  const [metric, setMetric] = useState('temperature')

  const load = useCallback(async () => {
    const [current, recent, history] = await Promise.all([currentWeather(), recentReadings(24), dailyHistory(1)])
    const error = current.error || recent.error
    setState((previous) => ({
      loading: false,
      error,
      reading: error ? previous.reading : current.data?.data?.[0] || null,
      device: error ? previous.device : current.data?.device || null,
      series: error ? previous.series : recent.data?.data || [],
      today: history.data?.data?.[0] || null,
    }))
  }, [])

  useEffect(() => {
    let active = true
    const run = () => active && load()
    run()
    const timer = setInterval(run, REFRESH_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [load])

  const { loading, error, reading, device, series, today } = state
  const place = placeLabel(home)
  const stale = isStale(reading?.measuredAt)
  const m = METRICS[metric]

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold md:text-3xl">
            {greeting(now)}, <span className="text-accent">{user?.userName}</span>
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-muted">
            <span>{now?.toLocaleDateString('en-GB', { timeZone: home?.timezone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span aria-hidden className="hidden sm:inline">·</span>
            <span className="inline-flex items-center gap-1">
              <HiOutlineMapPin aria-hidden />
              {home?.name}{place ? ` · ${place}` : ''}
              {!place && <Link href="/settings#home" className="ml-1 underline decoration-dotted">add your city</Link>}
            </span>
          </p>
        </div>
        {reading && (
          <p className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${stale ? 'border-amber-400/40 text-amber-300' : 'border-accent/30 text-accent'}`}>
            <span className={`h-2 w-2 rounded-full ${stale ? 'bg-amber-300' : 'animate-pulse bg-accent'}`} />
            {stale ? 'Last reading' : 'Live'} · {timeAgo(reading.measuredAt)}{device ? ` · ${device.name}` : ''}
          </p>
        )}
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {!loading && !reading && !error && <EmptyState />}

      {(loading || reading) && (
        <>
          <section className="grid grid-cols-3 gap-3 sm:gap-4">
            <MetricCard
              metric="temperature" loading={loading} value={reading?.temperature}
              note={comfortLabel(reading?.temperature, reading?.humidity)}
              extra={today ? `Today ${formatNumber(today.minTemperature, 1)}° – ${formatNumber(today.maxTemperature, 1)}°` : null}
            />
            <MetricCard
              metric="humidity" loading={loading} value={reading?.humidity}
              note={reading ? (reading.humidity < 30 ? 'Dry' : reading.humidity > 65 ? 'Humid' : 'Ideal range') : ''}
              extra={today ? `Ideal 30–60 % · today's average ${formatNumber(today.humidity, 0)} %` : null}
            />
            <MetricCard
              metric="lighting" loading={loading} value={reading?.lighting} approx
              note={lightLabel(reading?.lighting)}
              extra="Estimated from the light sensor"
            />
          </section>

          <section className="card">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Last 24 hours</h2>
                <p className="text-sm text-muted">{m.label} in {m.unit === 'lx' ? 'lux (approx.)' : m.unit}, 15-minute averages</p>
              </div>
              <div className="segmented" role="group" aria-label="Measurement">
                {Object.entries(METRICS).map(([key, value]) => (
                  <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>
                    {value.label}
                  </button>
                ))}
              </div>
            </div>
            {loading ? (
              <div className="h-[260px] animate-pulse rounded-xl bg-bgBlack" />
            ) : (
              <LineChart
                label={`${m.label}, last 24 hours`}
                height={260}
                color={m.color}
                points={series.map((p) => ({ x: new Date(p.time).getTime(), y: p[metric] }))}
                formatX={hourLabel(home?.timezone)}
                formatY={(v, long) => `${formatNumber(v, long ? m.digits : metric === 'temperature' ? 1 : 0)}${long || m.unit !== 'lx' ? ` ${m.unit}` : ''}`}
              />
            )}
          </section>
        </>
      )}
    </div>
  )
}

function MetricCard({ metric, value, note, extra, loading, approx }) {
  const m = METRICS[metric]
  return (
    <div className="card relative overflow-hidden p-3 sm:p-5">
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full opacity-10 blur-xl" style={{ background: m.color }} />
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted sm:gap-2 sm:text-sm">
        <span className="text-xl sm:text-2xl" style={{ color: m.color }}>{m.icon}</span>
        <span className="sm:hidden">{m.short}</span>
        <span className="hidden sm:inline">{m.label}</span>
      </div>
      {loading ? (
        <div className="mt-3 h-10 w-20 animate-pulse rounded bg-bgBlack sm:w-28" />
      ) : (
        <p className="mt-2 whitespace-nowrap text-2xl font-semibold tabular-nums sm:text-4xl" data-testid={`value-${metric}`}>
          {approx && value !== undefined && value !== null ? <span className="mr-0.5 text-lg text-muted sm:mr-1 sm:text-2xl">~</span> : null}
          {formatNumber(value, m.digits)}
          <span className="ml-0.5 text-sm font-medium text-muted sm:ml-1 sm:text-xl">{m.unit}</span>
        </p>
      )}
      <p className="mt-1 text-xs font-medium sm:text-sm" style={{ color: m.color }}>{note}</p>
      {extra && <p className="mt-3 hidden border-t border-line pt-3 text-xs text-muted sm:block">{extra}</p>}
    </div>
  )
}

function EmptyState() {
  return (
    <section className="card mx-auto max-w-2xl py-10 text-center">
      <MdSensors className="mx-auto text-5xl text-accent" aria-hidden />
      <h2 className="mt-3 text-xl font-semibold">No readings yet</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">
        Add a sensor in the settings, then flash the firmware with its key (or run the simulator).
        Its first reading will show up here within a minute.
      </p>
      <Link href="/settings#devices" className="btn btn-primary mt-6">Add a device</Link>
    </section>
  )
}
