import Link from "next/link"
import { ArrowRightIcon, type LucideIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@/components/ui/progress"
import type { AttendanceMetric } from "@/features/attendance/types"
import { formatPercentage } from "@/features/attendance/utils"
import { cn } from "@/lib/utils"

type AttendanceMetricCardProps = {
  title: string
  subtitle: string
  badgeLabel: string
  badgeVariant?: "default" | "info" | "secondary" | "teal"
  icon: LucideIcon
  iconToneClass: string
  metric: AttendanceMetric
  recordedLabel?: string
  recordedCount?: number
  denominatorNote?: string
  actionHref?: string
  actionLabel?: string
  highlight?: boolean
}

export function AttendanceMetricCard({
  title,
  subtitle,
  badgeLabel,
  badgeVariant = "info",
  icon: Icon,
  iconToneClass,
  metric,
  recordedLabel = "Recorded",
  recordedCount,
  denominatorNote = "Present + late count as attended; excused is excluded from percentage.",
  actionHref,
  actionLabel,
  highlight = false,
}: AttendanceMetricCardProps) {
  const totalRecorded = recordedCount ?? metric.total_sessions
  const pct = metric.attendance_percentage
  const progressValue = pct !== null && Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0

  return (
    <Card
      className={cn(
        "flex h-full flex-col",
        highlight && "bg-linear-to-br from-primary-soft/65 to-card"
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                iconToneClass
              )}
              aria-hidden="true"
            >
              <Icon className="size-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="text-xs">{subtitle}</CardDescription>
            </div>
          </div>
          <Badge
            variant={badgeVariant === "teal" ? "secondary" : badgeVariant}
            className={cn(
              "shrink-0",
              badgeVariant === "teal" &&
                "bg-teal-soft text-teal-soft-foreground"
            )}
          >
            {badgeLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {/* Authoritative Percentage */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {formatPercentage(pct)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {pct === null
                ? "No attendance percentage yet"
                : `${metric.attended} attended · ${metric.missed} missed`}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-right">
            <p className="text-[11px] font-medium text-muted-foreground">
              {recordedLabel}
            </p>
            <p className="text-sm font-semibold text-foreground tabular-nums">
              {totalRecorded}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <Progress
            value={progressValue}
            aria-label={`${title} percentage`}
          >
            <ProgressTrack className="h-2.5 bg-secondary">
              <ProgressIndicator
                className={cn(
                  pct === null && "opacity-0",
                  pct !== null && "from-primary to-brand-accent"
                )}
              />
            </ProgressTrack>
          </Progress>
          <p className="text-[11px] text-muted-foreground">{denominatorNote}</p>
        </div>

        {/* Status Counts */}
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatusStatTile
            label="Present"
            value={metric.present}
            toneClass="bg-success-soft/60 text-success-soft-foreground border-success/15"
          />
          <StatusStatTile
            label="Late"
            value={metric.late}
            toneClass="bg-warning-soft/60 text-warning-soft-foreground border-warning/20"
          />
          <StatusStatTile
            label="Absent"
            value={metric.absent}
            toneClass="bg-error-soft/60 text-error-soft-foreground border-error/15"
          />
          <StatusStatTile
            label="Excused"
            value={metric.excused}
            toneClass="bg-info-soft/60 text-info-soft-foreground border-info/15"
          />
        </dl>
      </CardContent>

      {actionHref && actionLabel ? (
        <CardFooter className="justify-end bg-surface-subtle/60 px-4 py-2.5">
          <Link
            href={actionHref}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{actionLabel}</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </CardFooter>
      ) : null}
    </Card>
  )
}

function StatusStatTile({
  label,
  value,
  toneClass,
}: {
  label: string
  value: number
  toneClass: string
}) {
  return (
    <div className={cn("rounded-xl border px-3 py-2", toneClass)}>
      <dt className="text-[11px] font-medium opacity-90">{label}</dt>
      <dd className="mt-0.5 text-base font-bold tabular-nums">{value}</dd>
    </div>
  )
}
