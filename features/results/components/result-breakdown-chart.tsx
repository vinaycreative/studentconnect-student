"use client"

import { cn } from "@/lib/utils"

type PerformanceDonutChartProps = {
  percentage: number | null
  correct: number
  incorrect: number
  unanswered: number
  className?: string
}

/**
 * Pure SVG Donut / Ring chart matching the SP-14 reference screenshot using
 * semantic CSS variable strokes only (zero external charting dependencies).
 */
export function PerformanceDonutChart({
  percentage,
  correct,
  incorrect,
  unanswered,
  className,
}: PerformanceDonutChartProps) {
  const total = Math.max(0, correct + incorrect + unanswered)
  const radius = 52
  const circumference = 2 * Math.PI * radius

  const correctPct = total > 0 ? (correct / total) * 100 : 0
  const incorrectPct = total > 0 ? (incorrect / total) * 100 : 0
  const unansweredPct = total > 0 ? (unanswered / total) * 100 : 0

  const correctLen = (correctPct / 100) * circumference
  const incorrectLen = (incorrectPct / 100) * circumference
  const unansweredLen = (unansweredPct / 100) * circumference

  const displayCenterPct =
    percentage !== null && Number.isFinite(percentage)
      ? `${Number.isInteger(percentage) ? percentage : Number(percentage.toFixed(1))}%`
      : total > 0
        ? `${Math.round(correctPct)}%`
        : "—"

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6",
        className
      )}
    >
      {/* Donut Ring */}
      <div className="relative flex size-36 shrink-0 items-center justify-center">
        <svg
          viewBox="0 0 132 132"
          className="size-full -rotate-90"
          role="img"
          aria-label={`Performance breakdown: ${correct} correct, ${incorrect} incorrect, ${unanswered} unanswered`}
        >
          {/* Base track */}
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            className="stroke-secondary"
            strokeWidth="16"
          />

          {/* Unanswered segment */}
          {unansweredLen > 0 ? (
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              className="stroke-muted-foreground/35"
              strokeWidth="16"
              strokeDasharray={`${unansweredLen} ${circumference}`}
              strokeDashoffset={-(correctLen + incorrectLen)}
              strokeLinecap="butt"
            />
          ) : null}

          {/* Incorrect segment */}
          {incorrectLen > 0 ? (
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              className="stroke-error"
              strokeWidth="16"
              strokeDasharray={`${incorrectLen} ${circumference}`}
              strokeDashoffset={-correctLen}
              strokeLinecap="butt"
            />
          ) : null}

          {/* Correct segment */}
          {correctLen > 0 ? (
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              className="stroke-success"
              strokeWidth="16"
              strokeDasharray={`${correctLen} ${circumference}`}
              strokeDashoffset={0}
              strokeLinecap="butt"
            />
          ) : null}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold leading-none tracking-tight text-foreground tabular-nums">
            {displayCenterPct}
          </span>
          <span className="mt-1 text-xs font-medium text-muted-foreground">
            Score
          </span>
        </div>
      </div>

      {/* Legend matching UI reference */}
      <ul className="w-full flex-1 space-y-3 text-sm tabular-nums">
        <LegendRow
          dotClass="bg-success"
          label={`Correct (${correct})`}
          percent={`${Math.round(correctPct)}%`}
        />
        <LegendRow
          dotClass="bg-error"
          label={`Incorrect (${incorrect})`}
          percent={`${Math.round(incorrectPct)}%`}
        />
        <LegendRow
          dotClass="bg-muted-foreground/45"
          label={`Unanswered (${unanswered})`}
          percent={`${Math.round(unansweredPct)}%`}
        />
      </ul>
    </div>
  )
}

function LegendRow({
  dotClass,
  label,
  percent,
}: {
  dotClass: string
  label: string
  percent: string
}) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2.5 text-foreground/90">
        <span
          className={cn("size-3 shrink-0 rounded-[4px]", dotClass)}
          aria-hidden="true"
        />
        <span className="font-medium">{label}</span>
      </span>
      <span className="font-bold text-foreground">{percent}</span>
    </li>
  )
}
