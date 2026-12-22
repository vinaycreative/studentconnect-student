"use client"

import * as React from "react"
import Link from "next/link"
import {
  AwardIcon,
  BarChart3Icon,
  CalendarCheck2Icon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  GiftIcon,
  LayersIcon,
  RefreshCwIcon,
  TrophyIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDate,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  MiniSparkline,
  RingSummaryChart,
  TrendLineChart,
  VerticalBarChart,
  formatMonthShort,
  type TrendSeries,
} from "@/features/progress/components/performance-charts"
import { useAcademicPerformance } from "@/features/progress/hooks/use-academic-performance"
import type {
  AcademicPerformanceData,
  PerfCourseEntry,
} from "@/features/progress/performance-schema"
import { mapProgressError } from "@/features/progress/utils"
import { cn } from "@/lib/utils"

type PerformanceTab =
  | "overview"
  | "courses"
  | "subjects"
  | "attendance"
  | "assignments"
  | "examinations"
  | "practice"

const PERF_TABS: ReadonlyArray<{ id: PerformanceTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "courses", label: "Course Performance" },
  { id: "subjects", label: "Subject Performance" },
  { id: "attendance", label: "Attendance" },
  { id: "assignments", label: "Assignments" },
  { id: "examinations", label: "Examinations" },
  { id: "practice", label: "Practice Progress" },
]

export function AcademicPerformanceView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <AcademicPerformanceContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function AcademicPerformanceContent({
  instituteId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [activeTab, setActiveTab] = React.useState<PerformanceTab>("overview")
  const [courseId, setCourseId] = React.useState("")
  const [fromDate, setFromDate] = React.useState("")
  const [toDate, setToDate] = React.useState("")

  // Unfiltered query provides stable course filter options
  const catalogQuery = useAcademicPerformance(instituteId, undefined, canQuery)
  const hasFilters = Boolean(courseId || fromDate || toDate)
  const filteredQuery = useAcademicPerformance(
    instituteId,
    {
      ...(courseId ? { course_id: courseId } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
    },
    canQuery && hasFilters
  )
  const activeQuery = hasFilters ? filteredQuery : catalogQuery
  const data = activeQuery.data

  const courseOptions = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const c of catalogQuery.data?.courses ?? []) {
      if (c.course) map.set(c.course.id, c.course.name)
    }
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [catalogQuery.data?.courses])

  const effectiveTz = data?.timezone ? resolveSafeTimeZone(data.timezone) : timeZone

  if (activeQuery.isLoading) {
    return <DashboardSectionSkeleton rows={6} />
  }

  if (activeQuery.isError || !data) {
    const mapped = mapProgressError(activeQuery.error)
    return (
      <DashboardSectionError
        title={mapped.title}
        message={mapped.message}
        retryable={mapped.retryable}
        onRetry={() => void activeQuery.refetch()}
      />
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Breadcrumb matching UI reference */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/progress" className="hover:text-foreground">
          Progress
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">My Progress</span>
      </nav>

      {/* Header + Filter Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Academic Performance &amp; Progress
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Track your attendance, assignments, examinations and practice progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {courseOptions.length > 0 ? (
            <select
              aria-label="Filter by course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-9 rounded-xl border border-input bg-card px-3 text-xs font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="">All Courses</option>
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : null}

          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-2.5 text-xs text-foreground"
          />
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => setToDate(e.target.value)}
            className="h-9 rounded-xl border border-input bg-card px-2.5 text-xs text-foreground"
          />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Refresh performance"
            disabled={activeQuery.isFetching}
            onClick={() => void activeQuery.refetch()}
          >
            <RefreshCwIcon
              className={cn("size-4", activeQuery.isFetching && "animate-spin")}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      {/* Underline Tab Bar matching UI reference */}
      <div
        role="tablist"
        aria-label="Academic performance sections"
        className="flex gap-5 overflow-x-auto border-b border-border"
      >
        {PERF_TABS.map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative shrink-0 pb-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
              {active ? (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
              ) : null}
            </button>
          )
        })}
      </div>

      {/* Active Tab Body */}
      {activeTab === "overview" ? (
        <OverviewTab
          data={data}
          timeZone={effectiveTz}
          onNavigateTab={setActiveTab}
        />
      ) : activeTab === "courses" ? (
        <CoursesTab courses={data.courses} />
      ) : activeTab === "subjects" ? (
        <SubjectsTab data={data} />
      ) : activeTab === "attendance" ? (
        <AttendanceTab data={data} />
      ) : activeTab === "assignments" ? (
        <AssignmentsTab data={data} />
      ) : activeTab === "examinations" ? (
        <ExaminationsTab data={data} timeZone={effectiveTz} />
      ) : (
        <PracticeProgressTab data={data} timeZone={effectiveTz} />
      )}

      {/* Quick Links to SP-15 Rankings & Achievements */}
      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
        <Link
          href="/progress/rankings"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/35"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground">
              <TrophyIcon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground group-hover:text-primary">
                Rankings &amp; Leaderboards
              </p>
              <p className="text-xs text-muted-foreground">
                Published batch, branch and institute ranks
              </p>
            </div>
          </div>
          <ChevronRightIcon className="size-4.5 text-muted-foreground" aria-hidden="true" />
        </Link>

        <Link
          href="/progress/rewards"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/35"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-purple-soft text-purple-soft-foreground">
              <GiftIcon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground group-hover:text-primary">
                Rewards &amp; Achievements
              </p>
              <p className="text-xs text-muted-foreground">
                Earned rewards and public showcase consent
              </p>
            </div>
          </div>
          <ChevronRightIcon className="size-4.5 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

function OverviewTab({
  data,
  timeZone,
  onNavigateTab,
}: {
  data: AcademicPerformanceData
  timeZone: string
  onNavigateTab: (tab: PerformanceTab) => void
}) {
  const { overall, trends, courses, recent_performance } = data
  const examAvg =
    overall.examinations.maximum_marks > 0
      ? Number(
          (
            (overall.examinations.obtained_marks * 100) /
            overall.examinations.maximum_marks
          ).toFixed(1)
        )
      : null

  // Build aligned monthly trend labels across attendance & assignment completion
  const { labels, series } = React.useMemo(() => {
    const monthsSet = new Set<string>()
    for (const p of trends.attendance) monthsSet.add(p.month)
    for (const p of trends.assignment_completion) monthsSet.add(p.month)
    const months = [...monthsSet].sort((a, b) => a.localeCompare(b))
    const attMap = new Map(trends.attendance.map((p) => [p.month, p.percentage]))
    const asnMap = new Map(
      trends.assignment_completion.map((p) => [p.month, p.percentage])
    )
    const monthLabels = months.map(formatMonthShort)

    const builtSeries: TrendSeries[] = [
      {
        id: "attendance",
        label: "Attendance",
        colorClass: "stroke-success",
        dotClass: "text-success bg-success",
        points: months.map((m, i) => ({
          label: monthLabels[i]!,
          value: attMap.get(m) ?? null,
        })),
      },
      {
        id: "assignments",
        label: "Assignments",
        colorClass: "stroke-info",
        dotClass: "text-info bg-info",
        points: months.map((m, i) => ({
          label: monthLabels[i]!,
          value: asnMap.get(m) ?? null,
        })),
      },
    ]

    return { labels: monthLabels, series: builtSeries }
  }, [trends])

  const subjectRows = React.useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; attendancePct: number | null }
    >()
    for (const course of courses) {
      for (const s of course.subject_attendance) {
        if (!map.has(s.id)) {
          map.set(s.id, {
            id: s.id,
            name: s.name,
            attendancePct: s.attendance_percentage,
          })
        }
      }
    }
    return [...map.values()].slice(0, 5)
  }, [courses])

  return (
    <div className="space-y-5">
      {/* 4 KPI Cards matching UI reference (zero fabricated delta percentages!) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <KpiTile
          icon={CalendarCheck2Icon}
          iconClass="bg-primary-soft text-primary"
          label="Attendance"
          value={formatPercentage(overall.attendance_percentage)}
          sub="Avg. across recorded lectures"
        />
        <KpiTile
          icon={FileTextIcon}
          iconClass="bg-info-soft text-info-soft-foreground"
          label="Assignments"
          value={formatPercentage(overall.assignments.completion_percentage)}
          sub={`${overall.assignments.submitted} / ${overall.assignments.eligible} submitted`}
        />
        <KpiTile
          icon={TrophyIcon}
          iconClass="bg-warning-soft text-warning-soft-foreground"
          label="Examinations"
          value={formatPercentage(examAvg)}
          sub={
            overall.examinations.result_count > 0
              ? `${overall.examinations.result_count} published result(s)`
              : "No published results"
          }
        />
        <KpiTile
          icon={LayersIcon}
          iconClass="bg-purple-soft text-purple-soft-foreground"
          label="Practice Tests"
          value={formatPercentage(overall.practice.accuracy_percentage)}
          sub="Accuracy • Practice Only"
          badge="Practice"
        />
      </div>

      {/* Trends + Subject Attendance Bars */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-base font-bold text-foreground">
              Recent Performance Trend
            </h2>
            <TrendLineChart
              labels={labels}
              series={series}
              emptyLabel="No monthly attendance or assignment records yet for this period."
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">
                Subject-wise Attendance
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab("subjects")}
                className="text-xs font-semibold text-primary hover:underline"
              >
                View All
              </button>
            </div>
            {subjectRows.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No subject attendance records yet.
              </p>
            ) : (
              <div className="space-y-3.5">
                {subjectRows.map((row) => (
                  <Link
                    key={row.id}
                    href={`/progress/subjects/${encodeURIComponent(row.id)}`}
                    className="block space-y-1.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-foreground">
                        {row.name}
                      </span>
                      <span className="font-bold text-foreground tabular-nums">
                        {formatPercentage(row.attendancePct)}
                      </span>
                    </div>
                    <Progress value={row.attendancePct ?? 0} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Courses + Recent Academic Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                Active Courses ({courses.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab("courses")}
                className="text-xs font-semibold text-primary hover:underline"
              >
                View All
              </button>
            </div>
            {courses.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No course enrollments found.
              </p>
            ) : (
              <div className="space-y-2.5">
                {courses.map((entry) => {
                  const batchName =
                    entry.batch_assignments.find((b) => !b.end_date)?.batch
                      ?.name ?? entry.batch_assignments[0]?.batch?.name
                  const href = entry.course
                    ? `/progress/courses/${encodeURIComponent(entry.course.id)}`
                    : "/progress"
                  return (
                    <Link
                      key={entry.enrollment_id}
                      href={href}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3.5 transition-colors hover:border-primary/35"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {entry.course?.name ?? "Enrolled Course"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {batchName ?? entry.enrollment_code}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge
                          variant="success"
                          className="rounded-md px-2 py-0.5 text-[11px] tabular-nums"
                        >
                          Att: {formatPercentage(entry.attendance?.attendance_percentage)}
                        </Badge>
                        <ChevronRightIcon
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-base font-bold text-foreground">
              Recent Academic Activity
            </h2>
            {recent_performance.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Recent exam results, assignment submissions, and practice
                attempts will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {recent_performance.slice(0, 6).map((item, idx) => {
                  const dateLabel = formatInstituteDate(item.date, timeZone)
                  const href =
                    item.kind === "examination" && item.exam_id
                      ? `/exams/results/${encodeURIComponent(item.exam_id)}`
                      : item.kind === "practice_test" && item.exam_id
                        ? `/exams/practice/${encodeURIComponent(item.exam_id)}`
                        : "/learn/assignments"
                  return (
                    <li key={`${item.kind}-${item.date}-${idx}`}>
                      <Link
                        href={href}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-primary"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-lg",
                              item.kind === "examination"
                                ? "bg-warning-soft text-warning-soft-foreground"
                                : item.kind === "practice_test"
                                  ? "bg-purple-soft text-purple-soft-foreground"
                                  : "bg-info-soft text-info-soft-foreground"
                            )}
                            aria-hidden="true"
                          >
                            {item.kind === "examination" ? (
                              <TrophyIcon className="size-4" />
                            ) : item.kind === "practice_test" ? (
                              <LayersIcon className="size-4" />
                            ) : (
                              <ClipboardCheckIcon className="size-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-foreground sm:text-sm">
                              {item.kind === "examination"
                                ? item.title ?? "Examination Result"
                                : item.kind === "practice_test"
                                  ? "Practice Test Attempt"
                                  : "Assignment Submission"}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {item.kind === "examination"
                                ? item.percentage !== null &&
                                  item.percentage !== undefined
                                  ? `Score: ${formatPercentage(item.percentage)}`
                                  : "Official result"
                                : item.kind === "practice_test"
                                  ? `Practice Only${
                                      item.percentage !== null &&
                                      item.percentage !== undefined
                                        ? ` • ${formatPercentage(item.percentage)}`
                                        : ""
                                    }`
                                  : `Status: ${item.status ?? "submitted"}`}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                          {dateLabel ?? ""}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function CoursesTab({ courses }: { courses: PerfCourseEntry[] }) {
  if (courses.length === 0) {
    return (
      <Card>
        <CardContent className="py-10">
          <DashboardSectionEmpty
            icon={BarChart3Icon}
            tone="primary"
            title="No course enrollments found"
            description="Course-wise academic performance appears once you are enrolled in a course."
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {courses.map((entry) => {
        const href = entry.course
          ? `/progress/courses/${encodeURIComponent(entry.course.id)}`
          : "/progress"
        const examAvg =
          entry.examinations.maximum_marks > 0
            ? (entry.examinations.obtained_marks * 100) /
              entry.examinations.maximum_marks
            : null
        return (
          <Link
            key={entry.enrollment_id}
            href={href}
            className="group rounded-2xl border border-border bg-card p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:border-primary/35 dark:shadow-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-foreground group-hover:text-primary">
                  {entry.course?.name ?? "Enrolled Course"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {entry.batch_assignments
                    .map((b) => b.batch?.name)
                    .filter(Boolean)
                    .join(", ") || entry.enrollment_code}
                </p>
              </div>
              <ChevronRightIcon
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="rounded-xl bg-surface-subtle p-2.5">
                <p className="text-[10px] font-medium text-muted-foreground">
                  Attendance
                </p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {formatPercentage(entry.attendance?.attendance_percentage)}
                </p>
              </div>
              <div className="rounded-xl bg-surface-subtle p-2.5">
                <p className="text-[10px] font-medium text-muted-foreground">
                  Assignments
                </p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {entry.assignments.submitted} / {entry.assignments.eligible}
                </p>
              </div>
              <div className="rounded-xl bg-surface-subtle p-2.5">
                <p className="text-[10px] font-medium text-muted-foreground">
                  Exams Avg
                </p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {formatPercentage(examAvg)}
                </p>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

function SubjectsTab({ data }: { data: AcademicPerformanceData }) {
  const rows = React.useMemo(() => {
    const map = new Map<
      string,
      {
        id: string
        name: string
        attendancePct: number | null
        asnSubmitted: number
        asnEligible: number
        examObtained: number
        examMax: number
        trend: Array<number | null>
      }
    >()

    for (const course of data.courses) {
      for (const s of course.subject_attendance) {
        const existing = map.get(s.id) ?? {
          id: s.id,
          name: s.name,
          attendancePct: s.attendance_percentage,
          asnSubmitted: 0,
          asnEligible: 0,
          examObtained: 0,
          examMax: 0,
          trend: [],
        }
        existing.attendancePct = s.attendance_percentage
        const trendEntry = data.trends.attendance_by_subject.find(
          (t) => t.subject_id === s.id
        )
        if (trendEntry) {
          existing.trend = trendEntry.months.map((m) => m.percentage)
        }
        map.set(s.id, existing)
      }
      for (const a of course.assignment_subjects) {
        const existing = map.get(a.subject_id)
        if (existing) {
          existing.asnSubmitted += a.submitted
          existing.asnEligible += a.eligible
        }
      }
      for (const ex of course.examinations.results) {
        for (const sub of ex.subjects) {
          if (sub.subject_id) {
            const existing = map.get(sub.subject_id)
            if (existing && sub.maximum_marks !== null) {
              existing.examObtained += sub.obtained_marks ?? 0
              existing.examMax += sub.maximum_marks
            }
          }
        }
      }
    }

    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [data])

  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No subject-level academic records found for this filter range.
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-subtle text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3 text-right">Attendance</th>
                <th className="px-4 py-3 text-right">Assignments</th>
                <th className="px-4 py-3 text-right">Examination</th>
                <th className="hidden px-4 py-3 text-center md:table-cell">
                  Attendance Trend
                </th>
                <th className="w-10 px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map((row) => {
                const examPct =
                  row.examMax > 0
                    ? Math.round((row.examObtained * 100) / row.examMax)
                    : null
                return (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-surface-subtle/65"
                  >
                    <td className="px-4 py-3.5 font-semibold text-foreground">
                      <Link
                        href={`/progress/subjects/${encodeURIComponent(row.id)}`}
                        className="hover:text-primary"
                      >
                        {row.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-success-soft-foreground tabular-nums">
                      {formatPercentage(row.attendancePct)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-foreground tabular-nums">
                      {row.asnEligible > 0
                        ? `${row.asnSubmitted} / ${row.asnEligible}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-foreground tabular-nums">
                      {examPct !== null ? `${examPct}%` : "—"}
                    </td>
                    <td className="hidden px-4 py-3.5 md:table-cell">
                      <div className="flex justify-center">
                        <MiniSparkline values={row.trend} />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <Link
                        href={`/progress/subjects/${encodeURIComponent(row.id)}`}
                        aria-label={`View ${row.name} performance`}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary"
                      >
                        <ChevronRightIcon className="size-4" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

function AttendanceTab({ data }: { data: AcademicPerformanceData }) {
  const totals = data.courses.reduce(
    (acc, c) => {
      if (c.attendance) {
        acc.present += c.attendance.present + c.attendance.late
        acc.absent += c.attendance.absent
        acc.excused += c.attendance.excused
      }
      return acc
    },
    { present: 0, absent: 0, excused: 0 }
  )

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Lecture Attendance Breakdown
            </h2>
            <Link
              href="/learn/attendance"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Open Attendance →
            </Link>
          </div>
          <RingSummaryChart
            centerValue={formatPercentage(data.overall.attendance_percentage)}
            centerLabel="Attendance"
            segments={[
              {
                label: "Attended (incl. late)",
                value: totals.present,
                strokeClass: "stroke-success",
                dotClass: "bg-success",
              },
              {
                label: "Absent",
                value: totals.absent,
                strokeClass: "stroke-error",
                dotClass: "bg-error",
              },
              {
                label: "Excused",
                value: totals.excused,
                strokeClass: "stroke-muted-foreground/40",
                dotClass: "bg-muted-foreground/45",
              },
            ]}
          />
          <p className="text-xs text-muted-foreground">
            Daily attendance is tracked separately inside Attendance → Daily.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-5">
          <h2 className="text-base font-bold text-foreground">
            Monthly Attendance Trend
          </h2>
          <VerticalBarChart
            points={data.trends.attendance.map((p) => ({
              label: formatMonthShort(p.month),
              value: p.percentage,
            }))}
            emptyLabel="No monthly lecture attendance records in this range."
          />
        </CardContent>
      </Card>
    </div>
  )
}

function AssignmentsTab({ data }: { data: AcademicPerformanceData }) {
  const totals = data.courses.reduce(
    (acc, c) => {
      acc.eligible += c.assignments.eligible
      acc.submitted += c.assignments.submitted
      acc.pending += c.assignments.pending
      acc.evaluated += c.assignments.evaluated
      acc.awarded += c.assignments.awarded_marks
      acc.max += c.assignments.maximum_marks
      return acc
    },
    { eligible: 0, submitted: 0, pending: 0, evaluated: 0, awarded: 0, max: 0 }
  )
  const evalPct =
    totals.max > 0 ? Math.round((totals.awarded * 100) / totals.max) : null

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Assignment Completion
            </h2>
            <Link
              href="/learn/assignments"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Open Assignments →
            </Link>
          </div>
          <RingSummaryChart
            centerValue={formatPercentage(
              data.overall.assignments.completion_percentage
            )}
            centerLabel="Completion"
            segments={[
              {
                label: "Submitted",
                value: totals.submitted,
                strokeClass: "stroke-success",
                dotClass: "bg-success",
              },
              {
                label: "Pending",
                value: totals.pending,
                strokeClass: "stroke-warning",
                dotClass: "bg-warning",
              },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <h2 className="text-base font-bold text-foreground">
            Evaluation Summary
          </h2>
          <dl className="divide-y divide-border/70 text-sm tabular-nums">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Evaluated Assignments</dt>
              <dd className="font-bold text-foreground">{totals.evaluated}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Evaluation Average</dt>
              <dd className="font-bold text-foreground">
                {evalPct !== null ? `${evalPct}%` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Total Evaluated Marks</dt>
              <dd className="font-bold text-foreground">
                {totals.max > 0
                  ? `${formatMarksNumber(totals.awarded)} / ${formatMarksNumber(totals.max)}`
                  : "—"}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}

function ExaminationsTab({
  data,
  timeZone,
}: {
  data: AcademicPerformanceData
  timeZone: string
}) {
  const results = data.courses.flatMap((c) => c.examinations.results)
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">
            Published Examination Performance
          </h2>
          <Link
            href="/exams/results"
            className="text-xs font-semibold text-primary hover:underline"
          >
            All Results →
          </Link>
        </div>
        {results.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No published formal examination results in this filter range.
            Practice test scores are kept separate under Practice Progress.
          </p>
        ) : (
          <div className="divide-y divide-border/70">
            {results.map((r) => (
              <Link
                key={r.exam_id}
                href={`/exams/results/${encodeURIComponent(r.exam_id)}`}
                className="flex items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-primary"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatInstituteDate(r.date, timeZone)}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="font-bold text-foreground">
                    {r.obtained_marks !== null && r.maximum_marks !== null
                      ? `${formatMarksNumber(r.obtained_marks)} / ${formatMarksNumber(r.maximum_marks)}`
                      : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPercentage(r.percentage)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function PracticeProgressTab({
  data,
  timeZone,
}: {
  data: AcademicPerformanceData
  timeZone: string
}) {
  const { practice } = data.overall
  return (
    <Card className="border-purple-soft-foreground/20">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AwardIcon className="size-4.5 text-purple-soft-foreground" aria-hidden="true" />
            <h2 className="text-base font-bold text-foreground">
              Practice Test Progress
            </h2>
            <Badge variant="info" className="rounded-md px-2 py-0.5 text-[10px]">
              Practice Only
            </Badge>
          </div>
          <Link
            href="/exams/practice"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-8"
            )}
          >
            Open Practice Tests
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
          <div className="rounded-xl bg-surface-subtle p-3">
            <p className="text-xs text-muted-foreground">Practice Tests</p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {practice.practice_test_count}
            </p>
          </div>
          <div className="rounded-xl bg-surface-subtle p-3">
            <p className="text-xs text-muted-foreground">Completed Attempts</p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {practice.completed_attempt_count}
            </p>
          </div>
          <div className="rounded-xl bg-surface-subtle p-3">
            <p className="text-xs text-muted-foreground">Best Score</p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {formatPercentage(practice.best_percentage)}
            </p>
          </div>
          <div className="rounded-xl bg-surface-subtle p-3">
            <p className="text-xs text-muted-foreground">Accuracy</p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {formatPercentage(practice.accuracy_percentage)}
            </p>
          </div>
        </div>

        {practice.recent_attempts.length > 0 ? (
          <div className="divide-y divide-border/70 border-t border-border pt-2">
            {practice.recent_attempts.slice(0, 6).map((a, idx) => (
              <Link
                key={`${a.exam_id}-${idx}`}
                href={`/exams/practice/${encodeURIComponent(a.exam_id)}`}
                className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-primary"
              >
                <span className="font-medium text-foreground">
                  Practice Attempt •{" "}
                  {a.submitted_at
                    ? formatInstituteDate(a.submitted_at, timeZone)
                    : ""}
                </span>
                <span className="font-bold text-foreground tabular-nums">
                  {formatPercentage(a.percentage)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Practice tests are kept strictly separate from official examination
            averages and grades.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function KpiTile({
  icon: Icon,
  iconClass,
  label,
  value,
  sub,
  badge,
}: {
  icon: React.ComponentType<{ className?: string }>
  iconClass: string
  label: string
  value: string
  sub: string
  badge?: string
}) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                iconClass
              )}
              aria-hidden="true"
            >
              <Icon className="size-4.5" />
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              {label}
            </span>
          </div>
          {badge ? (
            <Badge variant="info" className="hidden rounded-md px-1.5 py-0.5 text-[10px] sm:inline-flex">
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[28px]">
          {value}
        </p>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  )
}
