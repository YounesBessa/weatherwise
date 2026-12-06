import { useEffect, useState } from 'react'
import Layout from '../components/Layout'
import LineChart from '../components/LineChart'
import { METRICS } from '../components/Dashboard'
import { dailyHistory } from '../action/weather'
import { formatNumber } from '../components/lib/format'

const RANGES = [7, 30]

const dayLabel = (ms, long) =>
  new Date(ms).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(long ? { weekday: 'long' } : {}) })

// Daily summaries are keyed by calendar day (YYYY-MM-DD); plot them at noon UTC.
const dayMs = (date) => Date.parse(`${date}T12:00:00Z`)

function History() {
  const [days, setDays] = useState(7)
  const [metric, setMetric] = useState('temperature')
  const [state, setState] = useState({ loading: true, data: [], error: null })

  useEffect(() => {
    let active = true
    dailyHistory(days).then(({ data, error }) => {
      if (active) setState({ loading: false, data: data?.data || [], error })
    })
    return () => { active = false }
  }, [days])

  const { loading, data, error } = state
  const m = METRICS[metric]
  const points = data.map((d) => ({
    x: dayMs(d.date),
    y: d[metric],
    ...(metric === 'temperature' ? { low: d.minTemperature, high: d.maxTemperature } : {}),
  }))

  const selectRange = (value) => {
    setState((s) => ({ ...s, loading: true }))
    setDays(value)
  }

  return (
    <Layout title="History">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold md:text-3xl">History</h1>
            <p className="mt-1 text-muted">Daily averages of your home&apos;s readings</p>
          </div>
          <div className="segmented" role="group" aria-label="Period">
            {RANGES.map((value) => (
              <button key={value} type="button" aria-pressed={days === value} onClick={() => selectRange(value)}>
                {value} days
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>
        )}

        <section className="card">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">{m.label}</h2>
              <p className="text-sm text-muted">
                {metric === 'temperature' ? 'Daily average, shaded between the day’s min and max' : `Daily average in ${m.unit === 'lx' ? 'lux (approx.)' : m.unit}`}
              </p>
            </div>
            <div className="segmented" role="group" aria-label="Measurement">
              {Object.entries(METRICS).map(([key, value]) => (
                <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>{value.label}</button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="h-[280px] animate-pulse rounded-xl bg-bgBlack" />
          ) : (
            <LineChart
              label={`${m.label}, last ${days} days`}
              height={280}
              color={m.color}
              points={points}
              xTicks={days > 7 ? 6 : 7}
              formatX={dayLabel}
              formatY={(v, long) => `${formatNumber(v, long ? m.digits : metric === 'temperature' ? 1 : 0)}${long || m.unit !== 'lx' ? ` ${m.unit}` : ''}`}
            />
          )}
        </section>

        <section className="card overflow-hidden p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Day</th>
                <th className="px-3 py-3 text-right font-medium" style={{ color: METRICS.temperature.color }}>Temp.</th>
                <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">Min – max</th>
                <th className="px-3 py-3 text-right font-medium" style={{ color: METRICS.humidity.color }}>Humidity</th>
                <th className="px-5 py-3 text-right font-medium" style={{ color: METRICS.lighting.color }}>Light</th>
              </tr>
            </thead>
            <tbody>
              {!loading && data.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">No history yet: it fills up as your sensor sends readings.</td></tr>
              )}
              {[...data].reverse().map((d) => (
                <tr key={d.date} className="border-b border-line/60 last:border-0 hover:bg-cardHover">
                  <td className="px-5 py-3">
                    <span className="font-medium">{d.dayname}</span>
                    <span className="ml-2 text-muted">{dayLabel(dayMs(d.date))}</span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatNumber(d.temperature, 1)} °C</td>
                  <td className="hidden px-3 py-3 text-right tabular-nums text-muted sm:table-cell">
                    {formatNumber(d.minTemperature, 1)}° – {formatNumber(d.maxTemperature, 1)}°
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatNumber(d.humidity, 0)} %</td>
                  <td className="px-5 py-3 text-right tabular-nums">~{formatNumber(d.lighting, 0)} lx</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </Layout>
  )
}

export default History
