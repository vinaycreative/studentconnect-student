"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  CalendarCheck2Icon,
  FileTextIcon,
  LayersIcon,
  TrophyIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
  RingSummaryChart,
  TrendLineChart,
  VerticalBarChart,
  formatMonthShort,
} from "@/features/progress/components/performance-charts"
import { useCoursePerformance } from "@/features/progress/hooks/use-academic-performance"
import { mapProgressError } from "@/features/progress/utils"

export function CoursePerformanceView({ courseId }: { courseId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const isValid = isValidUuid(courseId)
  const fallbackTz = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <CoursePerformanceContent
      key={`${activeInstituteId}:${courseId}`}
      instituteId={activeInstituteId}
      courseId={courseId}
      isValid={isValid}
      isTransitioning={isTransitioning}
      fallbackTz={fallbackTz}
    />
  )
}

function CoursePerformanceContent({
  instituteId,
  courseId,
  isValid,
  isTransitioning,
  fallbackTz,
}: {
  instituteId: string
  courseId: string
  isValid: boolean
  isTransitioning: boolean
  fallbackTz: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning && isValid
  const query = useCoursePerformance(instituteId, courseId, undefined, canQuery)

  if (!isValid) {
    return (
      <div className="space-y-4">
        <BackToProgressLink />
        <DashboardSectionError
          title="Invalid course link"
          message="The requested course identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (query.isLoading) {
    return <DashboardSectionSkeleton rows={6} />
  }

  if (query.isError || !query.data || query.data.course_performance.length === 0) {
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

  const entry = query.data.course_performance[0]!
  const { trends } = query.data
  const timeZone = query.data.timezone
    ? resolveSafeTimeZone(query.data.timezone)
    : fallbackTz
  const examAvg =
    entry.examinations.maximum_marks > 0
      ? (entry.examinations.obtained_marks * 100) /
        entry.examinations.maximum_marks
      : null

  const examTrendLabels = trends.examinations
    .filter((e) => !e.course_id || e.course_id === courseId)
    .map((e) => formatInstituteDate(e.date, timeZone) ?? e.date)
  const examTrendPoints = trends.examinations
    .filter((e) => !e.course_id || e.course_id === courseId)
    .map((e, i) => ({ label: examTrendLabels[i]!, value: e.percentage }))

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
        <span className="font-medium text-foreground">Course Performance</span>
      </nav>

      <div className="flex items-start gap-2.5">
        <Link
          href="/progress"
          aria-label="Back to Progress"
          className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeftIcon className="size-5" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {entry.course?.name ?? "Course Performance"}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {entry.batch_assignments
              .map((b) => b.batch?.name)
              .filter(Boolean)
              .join(", ") || entry.enrollment_code}
          </p>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={CalendarCheck2Icon}
          label="Attendance"
          value={formatPercentage(entry.attendance?.attendance_percentage)}
          sub="Recorded lectures"
        />
        <StatCard
          icon={FileTextIcon}
          label="Assignments"
          value={`${entry.assignments.submitted} / ${entry.assignments.eligible}`}
          sub="Completed"
        />
        <StatCard
          icon={TrophyIcon}
          label="Examinations"
          value={formatPercentage(examAvg)}
          sub={`${entry.examinations.result_count} published`}
        />
        <StatCard
          icon={LayersIcon}
          label="Practice Best"
          value={formatPercentage(entry.practice.best_percentage)}
          sub="Practice Only"
        />
      </div>

      {/* Trend + Exam Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-base font-bold text-foreground">
              Examination Score Trend
            </h2>
            <TrendLineChart
              labels={examTrendLabels}
              series={[
                {
                  id: "exams",
                  label: "Examinations",
                  colorClass: "stroke-primary",
                  dotClass: "text-primary bg-primary",
                  points: examTrendPoints,
                },
              ]}
              emptyLabel="No published examination results yet for this course."
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-base font-bold text-foreground">
              Examination Summary
            </h2>
            {entry.examinations.results.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No published examination results yet.
              </p>
            ) : (
              <div className="divide-y divide-border/70 text-sm">
                {entry.examinations.results.map((r) => (
                  <Link
                    key={r.exam_id}
                    href={`/exams/results/${encodeURIComponent(r.exam_id)}`}
                    className="flex items-center justify-between gap-2 py-2.5 hover:text-primary"
                  >
                    <span className="truncate font-semibold text-foreground">
                      {r.title}
                    </span>
                    <span className="shrink-0 font-bold text-foreground tabular-nums">
                      {r.obtained_marks !== null && r.maximum_marks !== null
                        ? `${formatMarksNumber(r.obtained_marks)} / ${formatMarksNumber(r.maximum_marks)}`
                        : "—"}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        {formatPercentage(r.percentage)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assignment Donut + Attendance Bar Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-5">
            <h2 className="text-base font-bold text-foreground">
              Assignment Summary
            </h2>
            <RingSummaryChart
              centerValue={formatPercentage(
                entry.assignments.completion_percentage
              )}
              centerLabel="Completion"
              segments={[
                {
                  label: "Submitted",
                  value: entry.assignments.submitted,
                  strokeClass: "stroke-success",
                  dotClass: "bg-success",
                },
                {
                  label: "Pending",
                  value: entry.assignments.pending,
                  strokeClass: "stroke-warning",
                  dotClass: "bg-warning",
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            <h2 className="text-base font-bold text-foreground">
              Attendance Trend
            </h2>
            <VerticalBarChart
              points={trends.attendance.map((p) => ({
                label: formatMonthShort(p.month),
                value: p.percentage,
              }))}
            />
          </CardContent>
        </Card>
      </div>

      {/* Historical Batch Assignments */}
      {entry.batch_assignments.length > 0 ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="text-base font-bold text-foreground">
              Batch Assignments
            </h2>
            <div className="space-y-2">
              {entry.batch_assignments.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm"
                >
                  <span className="font-semibold text-foreground">
                    {b.batch?.name ?? "Batch"}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    <span>
                      {b.start_date} – {b.end_date ?? "Present"}
                    </span>
                    <Badge
                      variant={b.end_date ? "secondary" : "success"}
                      className="rounded-md px-2 py-0.5 text-[10px]"
                    >
                      {b.end_date ? "Historical" : "Active"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub: string
}) {
  return (
    <Card>
      <CardContent className="space-y-1.5 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          <span>{label}</span>
        </div>
        <p className="text-2xl font-bold text-foreground tabular-nums">{value}</p>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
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
