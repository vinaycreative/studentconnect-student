"use client"

import Link from "next/link"
import {
  AlertCircleIcon,
  CalendarCheck2Icon,
  GraduationCapIcon,
  LayersIcon,
  RefreshCwIcon,
  TargetIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type {
  DashboardAttendance,
  DashboardEnrollment,
  PracticeProgressSummary,
} from "@/features/dashboard/types"
import {
  formatPercentage,
  mapDashboardSectionError,
} from "@/features/dashboard/utils"
import { cn } from "@/lib/utils"

type DashboardKpiStripProps = {
  enrollments: DashboardEnrollment[]
  academicEnabled: boolean
  attendance: {
    data: DashboardAttendance | null
    isLoading: boolean
    isError: boolean
  }
  practiceProgress: {
    data?: PracticeProgressSummary
    isLoading: boolean
    isError: boolean
    error: unknown
    isFetching: boolean
    refetch: () => void
  }
}

export function DashboardKpiStrip({
  enrollments,
  academicEnabled,
  attendance,
  practiceProgress,
}: DashboardKpiStripProps) {
  const activeEnrollments = enrollments.filter(
    (item) => item.status === "active"
  ).length
  const uniqueBatchIds = new Set<string>()
  for (const enrollment of enrollments) {
    for (const assignment of enrollment.batches) {
      if (assignment.batch?.id) {
        uniqueBatchIds.add(assignment.batch.id)
      }
    }
  }
  const batchCount = uniqueBatchIds.size

  const lectureStats = attendance.data?.summary.lectures
  const attendancePercent = lectureStats?.attendance_percentage ?? null
  const attendanceSublabel = (() => {
    if (!attendance.data || !lectureStats) {
      return "No attendance yet"
    }
    if (lectureStats.total_eligible_lectures > 0) {
      return `${lectureStats.attended_lectures}/${lectureStats.total_eligible_lectures} lectures`
    }
    if (attendance.data.summary.daily.total_sessions > 0) {
      const dailyPct = formatPercentage(
        attendance.data.summary.daily.attendance_percentage
      )
      return `Daily: ${dailyPct}`
    }
    return "No eligible lectures"
  })()

  const practiceData = practiceProgress.data
  const practiceError = practiceProgress.isError
    ? mapDashboardSectionError(practiceProgress.error)
    : null

  return (
    <section
      aria-label="Academic snapshot"
      className={cn(
        "grid grid-cols-2 gap-3",
        academicEnabled && "lg:grid-cols-4"
      )}
    >
      {/* 1. Active Courses */}
      <KpiTile
        href={academicEnabled ? "/learn" : undefined}
        icon={GraduationCapIcon}
        tileTone="bg-info-soft text-info-soft-foreground"
        label="Courses"
        value={String(activeEnrollments)}
        sublabel={
          enrollments.length > activeEnrollments
            ? `${enrollments.length} total incl. on hold`
            : "Active enrollments"
        }
      />

      {/* 2. Assigned Batches */}
      <KpiTile
        href={academicEnabled ? "/learn" : undefined}
        icon={LayersIcon}
        tileTone="bg-teal-soft text-teal-soft-foreground"
        label="Batches"
        value={String(batchCount)}
        sublabel={batchCount === 1 ? "Active assignment" : "Active assignments"}
      />

      {/* 3. Attendance (hidden when academic entitlement is disabled) */}
      {academicEnabled ? (
        <div className="flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition-colors hover:border-primary/30 dark:shadow-none">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success-soft-foreground"
            aria-hidden="true"
          >
            <CalendarCheck2Icon className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              Attendance
            </p>
            {attendance.isLoading ? (
              <div
                className="mt-1 space-y-1.5"
                role="status"
                aria-label="Loading attendance"
              >
                <div className="h-5 w-14 animate-pulse rounded bg-muted" />
                <div className="h-3 w-20 animate-pulse rounded bg-muted" />
              </div>
            ) : attendance.isError ? (
              <p className="mt-0.5 text-xs font-medium text-error-soft-foreground">
                Unavailable
              </p>
            ) : (
              <Link
                href="/learn/attendance"
                className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <p className="mt-0.5 text-lg font-semibold leading-tight text-foreground tabular-nums group-hover:text-primary">
                  {formatPercentage(attendancePercent)}
                </p>
                <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                  {attendanceSublabel}
                </p>
              </Link>
            )}
          </div>
        </div>
      ) : null}

      {/* 4. Practice Accuracy (hidden when academic entitlement is disabled; strictly labeled as Practice per Decision [003]) */}
      {academicEnabled ? (
        <div className="flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition-colors hover:border-primary/30 dark:shadow-none">
          <div className="flex items-start justify-between gap-2">
            <div
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-soft text-purple-soft-foreground"
              aria-hidden="true"
            >
              <TargetIcon className="size-4" />
            </div>
            <Badge
              variant="secondary"
              className="px-2 py-0.5 text-[10px] font-medium"
            >
              Practice
            </Badge>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              Accuracy
            </p>
            {practiceProgress.isLoading ? (
              <div
                className="mt-1 space-y-1.5"
                role="status"
                aria-label="Loading practice accuracy"
              >
                <div className="h-5 w-14 animate-pulse rounded bg-muted" />
                <div className="h-3 w-20 animate-pulse rounded bg-muted" />
              </div>
            ) : practiceError ? (
              <div className="mt-0.5 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 truncate text-xs font-medium text-error-soft-foreground">
                  <AlertCircleIcon
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  Error
                </span>
                {practiceError.retryable ? (
                  <button
                    type="button"
                    onClick={practiceProgress.refetch}
                    disabled={practiceProgress.isFetching}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Retry practice accuracy"
                  >
                    <RefreshCwIcon
                      className={cn(
                        "size-3",
                        practiceProgress.isFetching && "animate-spin"
                      )}
                      aria-hidden="true"
                    />
                    Retry
                  </button>
                ) : null}
              </div>
            ) : (
              <Link
                href="/exams/practice"
                className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <p className="mt-0.5 text-lg font-semibold leading-tight text-foreground tabular-nums group-hover:text-primary">
                  {practiceData && practiceData.completed_attempt_count > 0
                    ? formatPercentage(practiceData.accuracy_percentage)
                    : "—"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                  {practiceData && practiceData.completed_attempt_count > 0
                    ? `${practiceData.completed_attempt_count} completed ${
                        practiceData.completed_attempt_count === 1
                          ? "attempt"
                          : "attempts"
                      }`
                    : "No attempts yet"}
                </p>
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </section>
  )
}

function KpiTile({
  href,
  icon: Icon,
  tileTone,
  label,
  value,
  sublabel,
}: {
  href?: string
  icon: React.ComponentType<{ className?: string }>
  tileTone: string
  label: string
  value: string
  sublabel: string
}) {
  const inner = (
    <>
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          tileTone
        )}
        aria-hidden="true"
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-lg font-semibold leading-tight text-foreground tabular-nums">
          {value}
        </p>
        <p className="truncate text-[11px] text-muted-foreground">{sublabel}</p>
      </div>
    </>
  )

  const baseClass =
    "flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] dark:shadow-none"

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          baseClass,
          "transition-colors outline-none hover:border-primary/30 focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        {inner}
      </Link>
    )
  }

  return <div className={baseClass}>{inner}</div>
}
