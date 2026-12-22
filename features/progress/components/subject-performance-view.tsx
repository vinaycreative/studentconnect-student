"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDate,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { isValidUuid } from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  TrendLineChart,
  formatMonthShort,
} from "@/features/progress/components/performance-charts"
import { useSubjectPerformance } from "@/features/progress/hooks/use-academic-performance"
import { mapProgressError } from "@/features/progress/utils"

export function SubjectPerformanceView({ subjectId }: { subjectId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const isValid = isValidUuid(subjectId)
  const fallbackTz = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <SubjectPerformanceContent
      key={`${activeInstituteId}:${subjectId}`}
      instituteId={activeInstituteId}
      subjectId={subjectId}
      isValid={isValid}
      isTransitioning={isTransitioning}
      fallbackTz={fallbackTz}
    />
  )
}

function SubjectPerformanceContent({
  instituteId,
  subjectId,
  isValid,
  isTransitioning,
  fallbackTz,
}: {
  instituteId: string
  subjectId: string
  isValid: boolean
  isTransitioning: boolean
  fallbackTz: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning && isValid
  const query = useSubjectPerformance(
    instituteId,
    subjectId,
    undefined,
    canQuery
  )

  if (!isValid) {
    return (
      <div className="space-y-4">
        <BackToProgressLink />
        <DashboardSectionError
          title="Invalid subject link"
          message="The requested subject identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (query.isLoading) {
    return <DashboardSectionSkeleton rows={5} />
  }

  if (query.isError || !query.data || query.data.courses.length === 0) {
    const mapped = mapProgressError(query.error)
    return (
      <div className="space-y-4">
        <BackToProgressLink />
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void query.refetch()}
        />
      </div>
    )
  }

  const timeZone = query.data.timezone
    ? resolveSafeTimeZone(query.data.timezone)
    : fallbackTz
  const subjectName =
    query.data.courses.find((c) => c.attendance?.name)?.attendance?.name ??
    "Subject Performance"

  return (
    <div className="space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/progress" className="hover:text-foreground">
          Progress
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">{subjectName}</span>
      </nav>

      <div className="flex items-center gap-2.5">
        <Link
          href="/progress"
          aria-label="Back to Progress"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeftIcon className="size-5" aria-hidden="true" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {subjectName}
        </h1>
      </div>

      {query.data.courses.map((row) => {
        const months = [
          ...new Set([
            ...row.trends.attendance.map((m) => m.month),
            ...row.trends.assignments.map((m) => m.month),
          ]),
        ].sort((a, b) => a.localeCompare(b))
        const attMap = new Map(
          row.trends.attendance.map((m) => [m.month, m.percentage])
        )
        const asnMap = new Map(
          row.trends.assignments.map((m) => [m.month, m.percentage])
        )
        const labels = months.map(formatMonthShort)

        return (
          <div key={row.enrollment_id} className="space-y-4">
            <Card>
              <CardContent className="space-y-4 p-5">
                <h2 className="text-base font-bold text-foreground">
                  {row.course?.name ?? "Enrolled Course"}
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
                  <div className="rounded-xl bg-surface-subtle p-3.5">
                    <p className="text-xs text-muted-foreground">
                      Lecture Attendance
                    </p>
                    <p className="mt-1 text-xl font-bold text-foreground">
                      {formatPercentage(row.attendance?.attendance_percentage)}
                    </p>
                    <Link
                      href="/learn/attendance/lectures"
                      className="mt-1 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      View lectures →
                    </Link>
                  </div>

                  <div className="rounded-xl bg-surface-subtle p-3.5">
                    <p className="text-xs text-muted-foreground">
                      Assignment Completion
                    </p>
                    <p className="mt-1 text-xl font-bold text-foreground">
                      {row.assignments.eligible > 0
                        ? `${row.assignments.submitted} / ${row.assignments.eligible}`
                        : "—"}
                    </p>
                    <Link
                      href="/learn/assignments"
                      className="mt-1 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      View assignments →
                    </Link>
                  </div>

                  <div className="rounded-xl bg-surface-subtle p-3.5">
                    <p className="text-xs text-muted-foreground">
                      Published Exams
                    </p>
                    <p className="mt-1 text-xl font-bold text-foreground">
                      {row.examination_results.length}
                    </p>
                    <Link
                      href="/exams/results"
                      className="mt-1 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      View results →
                    </Link>
                  </div>
                </div>

                <TrendLineChart
                  labels={labels}
                  series={[
                    {
                      id: "att",
                      label: "Attendance",
                      colorClass: "stroke-success",
                      dotClass: "text-success bg-success",
                      points: months.map((m, i) => ({
                        label: labels[i]!,
                        value: attMap.get(m) ?? null,
                      })),
                    },
                    {
                      id: "asn",
                      label: "Assignments",
                      colorClass: "stroke-info",
                      dotClass: "text-info bg-info",
                      points: months.map((m, i) => ({
                        label: labels[i]!,
                        value: asnMap.get(m) ?? null,
                      })),
                    },
                  ]}
                  emptyLabel="No monthly attendance or assignment trends for this subject."
                />

                {row.examination_results.length > 0 ? (
                  <div className="divide-y divide-border/70 border-t border-border pt-2">
                    {row.examination_results.map((ex, idx) => (
                      <Link
                        key={`${ex.exam_id}-${idx}`}
                        href={`/exams/results/${encodeURIComponent(ex.exam_id)}`}
                        className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-primary"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {ex.title}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {formatInstituteDate(ex.date, timeZone)}
                          </p>
                        </div>
                        <span className="font-bold text-foreground tabular-nums">
                          {ex.obtained_marks !== null &&
                          ex.maximum_marks !== null
                            ? `${formatMarksNumber(ex.obtained_marks)} / ${formatMarksNumber(ex.maximum_marks)}`
                            : "—"}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        )
      })}
    </div>
  )
}

function BackToProgressLink() {
  return (
    <Link
      href="/progress"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Progress</span>
    </Link>
  )
}
