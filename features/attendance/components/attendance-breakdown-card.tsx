import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@/components/ui/progress"
import type { AttendanceGroup } from "@/features/attendance/types"
import { formatPercentage } from "@/features/attendance/utils"
import { cn } from "@/lib/utils"

type AttendanceBreakdownItemProps = {
  group: AttendanceGroup
  kind: "course" | "subject"
  subtitle?: string | null
  href?: string
  showDetailedStatus?: boolean
}

export function AttendanceBreakdownItem({
  group,
  kind,
  subtitle,
  href,
  showDetailedStatus = false,
}: AttendanceBreakdownItemProps) {
  const pct = group.attendance_percentage
  const progressValue =
    pct !== null && Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0

  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-3.5 transition-colors hover:border-primary/25">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-foreground">
              {group.name}
            </p>
            {group.code ? (
              <Badge
                variant="outline"
                className="px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
              >
                {group.code}
              </Badge>
            ) : null}
          </div>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {subtitle}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {group.total_sessions}{" "}
              {group.total_sessions === 1
                ? "recorded lecture"
                : "recorded lectures"}
              {group.attended + group.missed > 0
                ? ` · ${group.attended} attended, ${group.missed} missed`
                : ""}
            </p>
          )}
        </div>

        <div className="shrink-0 text-right">
          <p className="text-lg font-bold leading-tight text-foreground tabular-nums">
            {formatPercentage(pct)}
          </p>
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            {kind === "course" ? "Course" : "Subject"}
          </p>
        </div>
      </div>

      <div className="mt-2.5">
        <Progress
          value={progressValue}
          aria-label={`${group.name} attendance percentage`}
        >
          <ProgressTrack className="h-2 bg-secondary">
            <ProgressIndicator className={cn(pct === null && "opacity-0")} />
          </ProgressTrack>
        </Progress>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
          <span className="rounded-full bg-success-soft px-2 py-0.5 font-medium text-success-soft-foreground">
            P: {group.present}
          </span>
          <span className="rounded-full bg-warning-soft px-2 py-0.5 font-medium text-warning-soft-foreground">
            L: {group.late}
          </span>
          <span className="rounded-full bg-error-soft px-2 py-0.5 font-medium text-error-soft-foreground">
            A: {group.absent}
          </span>
          <span className="rounded-full bg-info-soft px-2 py-0.5 font-medium text-info-soft-foreground">
            E: {group.excused}
          </span>
          {showDetailedStatus ? (
            <span className="px-1 text-muted-foreground">
              Total: {group.total_sessions}
            </span>
          ) : null}
        </div>

        {href ? (
          <Link
            href={href}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>View lectures</span>
            <ArrowRightIcon className="size-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </div>
  )
}
