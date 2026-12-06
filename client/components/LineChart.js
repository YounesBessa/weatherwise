import { useEffect, useState } from 'react'

const PAD = { top: 16, right: 16, bottom: 28, left: 44 }

// Rounds the axis range to "nice" steps and returns the tick values.
export function niceTicks(min, max, count = 4) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1]
  if (min === max) {
    min -= 1
    max += 1
  }
  const raw = (max - min) / count
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)
  const start = Math.floor(min / step) * step
  const ticks = []
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Number(v.toFixed(6)))
  if (ticks[ticks.length - 1] < max) ticks.push(Number((ticks[ticks.length - 1] + step).toFixed(6)))
  return ticks
}

function useWidth() {
  const [element, ref] = useState(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return
    // The observer also reports the initial size.
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [ref, width]
}

// Small dependency-free SVG line chart.
//   points: [{ x: number (ms), y: number, low?: number, high?: number }]
//   low/high draw a shaded band (e.g. daily min/max temperature).
export default function LineChart({ points, color, height = 240, formatX, formatY, label, xTicks = 6 }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)

  if (!points?.length) {
    return (
      <div ref={ref} className="flex items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted" style={{ height }}>
        No data for this period yet
      </div>
    )
  }

  const xs = points.map((p) => p.x)
  const ys = points.flatMap((p) => [p.y, p.low, p.high]).filter((v) => Number.isFinite(v))
  const ticks = niceTicks(Math.min(...ys), Math.max(...ys))
  const [yMin, yMax] = [ticks[0], ticks[ticks.length - 1]]
  const [xMin, xMax] = [Math.min(...xs), Math.max(...xs)]
  const innerW = Math.max(width - PAD.left - PAD.right, 10)
  const innerH = height - PAD.top - PAD.bottom
  const sx = (x) => PAD.left + (xMax === xMin ? innerW / 2 : ((x - xMin) / (xMax - xMin)) * innerW)
  const sy = (y) => PAD.top + innerH - ((y - yMin) / (yMax - yMin)) * innerH

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
  const area = `${line} L${sx(xMax).toFixed(1)},${PAD.top + innerH} L${sx(xMin).toFixed(1)},${PAD.top + innerH} Z`
  const hasBand = points.some((p) => Number.isFinite(p.low) && Number.isFinite(p.high))
  const band = hasBand
    ? [
        ...points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.high ?? p.y).toFixed(1)}`),
        ...[...points].reverse().map((p) => `L${sx(p.x).toFixed(1)},${sy(p.low ?? p.y).toFixed(1)}`),
        'Z',
      ].join(' ')
    : null

  const step = Math.max(1, Math.ceil(points.length / xTicks))
  const xLabels = points.filter((_, i) => i % step === 0)
  const gradientId = `fill-${label?.replace(/\W/g, '') || 'chart'}`

  const onMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    let best = 0
    points.forEach((p, i) => {
      if (Math.abs(sx(p.x) - x) < Math.abs(sx(points[best].x) - x)) best = i
    })
    setHover(best)
  }

  const active = hover !== null ? points[hover] : null

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={sy(t)} y2={sy(t)} stroke="var(--color-line)" strokeDasharray="3 4" />
              <text x={PAD.left - 8} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
                {formatY ? formatY(t) : t}
              </text>
            </g>
          ))}
          {xLabels.map((p) => (
            <text key={p.x} x={sx(p.x)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
              {formatX ? formatX(p.x) : p.x}
            </text>
          ))}
          {band ? <path d={band} fill={color} opacity="0.15" /> : <path d={area} fill={`url(#${gradientId})`} />}
          <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {points.length <= 31 && points.map((p) => <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r="3" fill={color} />)}
          {active && (
            <g>
              <line x1={sx(active.x)} x2={sx(active.x)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--color-muted)" strokeOpacity="0.5" />
              <circle cx={sx(active.x)} cy={sy(active.y)} r="5" fill={color} stroke="var(--color-bgBlack)" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {active && (
        <div
          className="pointer-events-none absolute top-1 rounded-lg border border-line bg-bgBlack/95 px-3 py-2 text-xs shadow-lg"
          style={{ left: Math.min(Math.max(sx(active.x) - 70, 0), Math.max(width - 140, 0)), width: 140 }}
        >
          <div className="text-muted">{formatX ? formatX(active.x, true) : active.x}</div>
          <div className="mt-0.5 text-sm font-semibold" style={{ color }}>{formatY ? formatY(active.y, true) : active.y}</div>
          {Number.isFinite(active.low) && (
            <div className="text-muted">{formatY(active.low, true)} – {formatY(active.high, true)}</div>
          )}
        </div>
      )}
    </div>
  )
}
