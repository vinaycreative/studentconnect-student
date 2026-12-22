"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type TrendPoint = {
  label: string
  value: number | null
}

export type TrendSeries = {
  id: string
  label: string
  colorClass: string
  dotClass: string
  points: TrendPoint[]
}

const CHART_WIDTH = 460
const CHART_HEIGHT = 176
const PAD_LEFT = 36
const PAD_RIGHT = 16
const PAD_TOP = 16
const PAD_BOTTOM = 28

export function formatMonthShort(monthKey: string): string {
  const parts = monthKey.split("-")
  if (parts.length !== 2) return monthKey
  const year = Number(parts[0])
  const month = Number(parts[1])
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return monthKey
  }
  return new Intl.DateTimeFormat("en-IN", { month: "short" }).format(
    new Date(year, month - 1, 1)
  )
}

/**
 * Responsive multi-series SVG line chart. Never interpolates missing/null
 * points — breaks path segments cleanly wherever data is absent.
 */
export function TrendLineChart({
  series,
  labels,
  emptyLabel = "No trend records available for this period.",
  className,
}: {
  series: TrendSeries[]
  labels: string[]
  emptyLabel?: string
  className?: string
}) {
  const hasAnyPoint = series.some((s) =>
    s.points.some((p) => p.value !== null && Number.isFinite(p.value))
  )

  if (!hasAnyPoint || labels.length === 0) {
    return (
      <div
        className={cn(
          "flex h-44 items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle/60 px-4 text-center text-xs text-muted-foreground",
          className
        )}
      >
        {emptyLabel}
      </div>
    )
  }

  const innerW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT
  const innerH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM
  const xFor = (idx: number) =>
    labels.length === 1
      ? PAD_LEFT + innerW / 2
      : PAD_LEFT + (idx / (labels.length - 1)) * innerW
  const yFor = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val))
    return PAD_TOP + innerH - (clamped / 100) * innerH
  }

  const yTicks = [0, 25, 50, 75, 100]

  return (
    <div className={cn("space-y-3", className)}>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {series.map((s) => (
          <span
            key={s.id}
            className="inline-flex items-center gap-1.5 font-medium text-foreground/85"
          >
            <span
              className={cn("size-2.5 shrink-0 rounded-full", s.dotClass)}
              aria-hidden="true"
            />
            <span>{s.label}</span>
          </span>
        ))}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="h-44 w-full min-w-[280px]"
          role="img"
          aria-label={series.map((s) => s.label).join(", ") + " trend chart"}
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = yFor(tick)
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y1={y}
                  y2={y}
                  className="stroke-border"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                />
                <text
                  x={PAD_LEFT - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px] tabular-nums"
                >
                  {tick}%
                </text>
              </g>
            )
          })}

          {/* X-axis labels */}
          {labels.map((label, idx) => (
            <text
              key={`${label}-${idx}`}
              x={xFor(idx)}
              y={CHART_HEIGHT - 8}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {label}
            </text>
          ))}

          {/* Series paths (break on null — never fabricate missing values) */}
          {series.map((s) => {
            const segments: string[] = []
            let current = ""
            s.points.forEach((pt, idx) => {
              if (pt.value === null || !Number.isFinite(pt.value)) {
                if (current) {
                  segments.push(current)
                  current = ""
                }
                return
              }
              const cmd = current ? "L" : "M"
              current += `${cmd}${xFor(idx).toFixed(1)},${yFor(pt.value).toFixed(1)} `
            })
            if (current) segments.push(current)

            return (
              <g key={s.id}>
                {segments.map((d, segIdx) => (
                  <path
                    key={segIdx}
                    d={d}
                    fill="none"
                    className={s.colorClass}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {s.points.map((pt, idx) =>
                  pt.value !== null && Number.isFinite(pt.value) ? (
                    <circle
                      key={idx}
                      cx={xFor(idx)}
                      cy={yFor(pt.value)}
                      r="4"
                      className={cn(s.dotClass, "fill-current stroke-card")}
                      strokeWidth="1.5"
                    >
                      <title>{`${s.label} • ${pt.label}: ${Math.round(pt.value)}%`}</title>
                    </circle>
                  ) : null
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

/**
 * Clean vertical bar chart matching the SP-16 Attendance Trend visual.
 */
export function VerticalBarChart({
  points,
  barClass = "fill-primary/45",
  emptyLabel = "No recorded data for this period.",
  className,
}: {
  points: TrendPoint[]
  barClass?: string
  emptyLabel?: string
  className?: string
}) {
  const valid = points.filter((p) => p.value !== null && Number.isFinite(p.value))
  if (valid.length === 0) {
    return (
      <div
        className={cn(
          "flex h-40 items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle/60 px-4 text-center text-xs text-muted-foreground",
          className
        )}
      >
        {emptyLabel}
      </div>
    )
  }

  const w = 360
  const h = 156
  const padL = 32
  const padR = 12
  const padT = 22
  const padB = 26
  const innerW = w - padL - padR
  const innerH = h - padT - padB
  const slotW = innerW / points.length
  const barW = Math.min(34, slotW * 0.56)

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("h-40 w-full", className)}
      role="img"
      aria-label="Attendance bar chart"
    >
      {[0, 50, 100].map((tick) => {
        const y = padT + innerH - (tick / 100) * innerH
        return (
          <g key={tick}>
            <line
              x1={padL}
              x2={w - padR}
              y1={y}
              y2={y}
              className="stroke-border"
              strokeWidth="1"
              strokeDasharray={tick === 0 ? undefined : "3 3"}
            />
            <text
              x={padL - 5}
              y={y + 3.5}
              textAnchor="end"
              className="fill-muted-foreground text-[10px] tabular-nums"
            >
              {tick}%
            </text>
          </g>
        )
      })}

      {points.map((pt, idx) => {
        const cx = padL + slotW * idx + slotW / 2
        const x = cx - barW / 2
        const val =
          pt.value !== null && Number.isFinite(pt.value)
            ? Math.max(0, Math.min(100, pt.value))
            : null
        const barH = val !== null ? (val / 100) * innerH : 0
        const y = padT + innerH - barH

        return (
          <g key={`${pt.label}-${idx}`}>
            {val !== null ? (
              <>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx="6"
                  className={barClass}
                >
                  <title>{`${pt.label}: ${Math.round(val)}%`}</title>
                </rect>
                <text
                  x={cx}
                  y={y - 6}
                  textAnchor="middle"
                  className="fill-foreground text-[10px] font-bold tabular-nums"
                >
                  {Math.round(val)}%
                </text>
              </>
            ) : null}
            <text
              x={cx}
              y={h - 8}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {pt.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function RingSummaryChart({
  centerValue,
  centerLabel,
  segments,
}: {
  centerValue: string
  centerLabel: string
  segments: Array<{
    label: string
    value: number
    strokeClass: string
    dotClass: string
  }>
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0)
  const radius = 48
  const circumference = 2 * Math.PI * radius

  const computedSegments = React.useMemo(() => {
    return segments.reduce<
      Array<
        (typeof segments)[number] & { len: number; offset: number }
      >
    >((acc, seg) => {
      const len = total > 0 ? (Math.max(0, seg.value) / total) * circumference : 0
      const prev = acc[acc.length - 1]
      const offset = prev ? prev.offset + prev.len : 0
      return [...acc, { ...seg, len, offset }]
    }, [])
  }, [segments, total, circumference])

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative flex size-32 shrink-0 items-center justify-center">
        <svg viewBox="0 0 124 124" className="size-full -rotate-90" role="img" aria-label={centerLabel}>
          <circle
            cx="62"
            cy="62"
            r={radius}
            fill="none"
            className="stroke-secondary"
            strokeWidth="14"
          />
          {computedSegments.map((seg) =>
            seg.len > 0 ? (
              <circle
                key={seg.label}
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                className={seg.strokeClass}
                strokeWidth="14"
                strokeDasharray={`${seg.len} ${circumference}`}
                strokeDashoffset={-seg.offset}
              />
            ) : null
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold leading-none text-foreground tabular-nums">
            {centerValue}
          </span>
          <span className="mt-1 text-[10px] font-medium text-muted-foreground">
            {centerLabel}
          </span>
        </div>
      </div>

      <ul className="w-full flex-1 space-y-2.5 text-sm tabular-nums">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-foreground/85">
              <span
                className={cn("size-2.5 shrink-0 rounded-[3px]", seg.dotClass)}
                aria-hidden="true"
              />
              <span className="font-medium">{seg.label}</span>
            </span>
            <span className="font-bold text-foreground">{seg.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MiniSparkline({
  values,
  strokeClass = "stroke-primary",
}: {
  values: Array<number | null>
  strokeClass?: string
}) {
  const numeric = values.filter((v): v is number => v !== null && Number.isFinite(v))
  if (numeric.length < 2) {
    return <span className="text-xs text-muted-foreground">—</span>
  }
  const w = 96
  const h = 28
  const pad = 3
  const stepX = (w - pad * 2) / (values.length - 1)
  const pts: string[] = []
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) return
    const clamped = Math.max(0, Math.min(100, v))
    const x = pad + i * stepX
    const y = pad + (h - pad * 2) * (1 - clamped / 100)
    pts.push(`${pts.length === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
  })
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-24" aria-hidden="true">
      <path
        d={pts.join(" ")}
        fill="none"
        className={strokeClass}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
