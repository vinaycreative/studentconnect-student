"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarCheck2Icon,
  CalendarDaysIcon,
  ClipboardCheckIcon,
  InfoIcon,
  LayersIcon,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { LearnSectionTabs } from "@/features/learn/components/learn-section-tabs"
import { useStudentCourses } from "@/features/learn/hooks/use-learn-data"
import { AttendanceBreakdownItem } from "@/features/attendance/components/attendance-breakdown-card"
import { AttendanceMetricCard } from "@/features/attendance/components/attendance-metric-card"
import { AttendanceSubnav } from "@/features/attendance/components/attendance-subnav"
import { useAttendanceSummary } from "@/features/attendance/hooks/use-attendance-data"
import {
  formatDateRange,
  getUniqueCourseOptions,
  isValidIsoDate,
  mapAttendanceError,
  resolveSafeTimeZone,
} from "@/features/attendance/utils"

export function AttendanceOverviewView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const initialCourse = searchParams.get("course") ?? ""
  const initialFrom = searchParams.get("from_date") ?? ""
  const initialTo = searchParams.get("to_date") ?? ""

  const [selectedCourseId, setSelectedCourseId] = React.useState(initialCourse)
  const [fromDate, setFromDate] = React.useState(
    isValidIsoDate(initialFrom) ? initialFrom : ""
  )
  const [toDate, setToDate] = React.useState(
    isValidIsoDate(initialTo) ? initialTo : ""
  )

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const hasInvalidRange = Boolean(fromDate && toDate && fromDate > toDate)

  const coursesQuery = useStudentCourses(activeInstituteId, canQuery)
  const enrollments = React.useMemo(
    () => coursesQuery.data ?? [],
    [coursesQuery.data]
  )
  const courseOptions = React.useMemo(
    () => getUniqueCourseOptions(enrollments),
    [enrollments]
  )

  const summaryFilters = React.useMemo(
    () => ({
      course_id: selectedCourseId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
    }),
    [selectedCourseId, fromDate, toDate]
  )

  const summaryQuery = useAttendanceSummary(
    activeInstituteId,
    summaryFilters,
    canQuery && !hasInvalidRange
  )

  const summary = summaryQuery.data
  const errorMeta = summaryQuery.isError
    ? mapAttendanceError(summaryQuery.error)
    : null
  const hasFilters = Boolean(selectedCourseId || fromDate || toDate)

  const handleClearFilters = () => {
    setSelectedCourseId("")
    setFromDate("")
    setToDate("")
  }

  const courseQuerySuffix = selectedCourseId
    ? `?course=${encodeURIComponent(selectedCourseId)}`
    : ""

  const rangeDescription =
    fromDate && toDate
      ? formatDateRange(fromDate, toDate, timeZone)
      : fromDate
        ? `From ${fromDate}`
        : toDate
          ? `Through ${toDate}`
          : "All recorded finalized attendance"

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Attendance"
        subtitle={`Track your lecture and daily attendance in institute timezone (${timeZone})`}
      />

      <AttendanceSubnav />

      {/* Filter Bar */}
      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="attendance-overview-course" className="text-xs">
                Course
              </Label>
              <select
                id="attendance-overview-course"
                value={selectedCourseId}
                onChange={(event) => setSelectedCourseId(event.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="">All enrolled courses</option>
                {courseOptions.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} ({course.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="attendance-overview-from" className="text-xs">
                From date
              </Label>
              <Input
                id="attendance-overview-from"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="attendance-overview-to" className="text-xs">
                To date
              </Label>
              <Input
                id="attendance-overview-to"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="flex items-center justify-between gap-2 lg:justify-end">
              {hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearFilters}
                  className="w-full sm:w-auto"
                >
                  Clear filters
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {rangeDescription}
                </p>
              )}
            </div>
          </div>

          {hasInvalidRange ? (
            <p
              role="alert"
              className="mt-2.5 text-xs font-medium text-error-soft-foreground"
            >
              Start date must be on or before end date.
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Authoritative Overview Cards */}
      {summaryQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[0, 1].map((index) => (
            <Card key={index}>
              <CardHeader>
                <div className="h-5 w-1/2 animate-pulse rounded-md bg-muted" />
                <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-muted" />
              </CardHeader>
              <CardContent>
                <DashboardSectionSkeleton rows={3} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void summaryQuery.refetch()}
          isRetrying={summaryQuery.isFetching}
        />
      ) : !summary ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={CalendarCheck2Icon}
              tone="info"
              title="No attendance summary available"
              description="Attendance summaries appear here once your institute finalizes attendance sessions."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Lecture Attendance Summary (Distinct) */}
            <AttendanceMetricCard
              title="Lecture Attendance"
              subtitle={`Authoritative summary · ${rangeDescription}`}
              badgeLabel="Lecture-wise"
              badgeVariant="default"
              icon={ClipboardCheckIcon}
              iconToneClass="bg-primary-soft text-primary"
              metric={summary.lectures}
              recordedLabel="Recorded lectures"
              recordedCount={summary.lectures.total_eligible_lectures}
              actionHref={`/learn/attendance/lectures${courseQuerySuffix}`}
              actionLabel="View lecture history"
              highlight
            />

            {/* Daily Attendance Summary (Distinct) */}
            <AttendanceMetricCard
              title="Daily Attendance"
              subtitle="Separate daily session record"
              badgeLabel="Daily Check-in"
              badgeVariant="teal"
              icon={CalendarDaysIcon}
              iconToneClass="bg-teal-soft text-teal-soft-foreground"
              metric={summary.daily}
              recordedLabel="Recorded days"
              recordedCount={summary.daily.total_sessions}
              denominatorNote="Tracked separately from lecture attendance and never combined into a single percentage."
              actionHref={`/learn/attendance/daily${courseQuerySuffix}`}
              actionLabel="Open daily calendar"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            <InfoIcon
              className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Daily attendance and lecture attendance are reported separately
              using authoritative institute records. Holidays, cancelled lectures,
              and unrecorded sessions are not counted as absences.
            </p>
          </div>

          {/* Course-wise & Subject-wise Breakdown Preview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Courses */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div
                    className="flex size-8 items-center justify-center rounded-lg bg-info-soft text-info-soft-foreground"
                    aria-hidden="true"
                  >
                    <BookOpenIcon className="size-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base">By Course</CardTitle>
                    <CardDescription className="text-xs">
                      Lecture attendance per enrolled course
                    </CardDescription>
                  </div>
                </div>
                {summary.courses.length > 0 ? (
                  <CardAction>
                    <Link
                      href={`/learn/attendance/breakdown${courseQuerySuffix}`}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>View all</span>
                      <ArrowRightIcon className="size-3" aria-hidden="true" />
                    </Link>
                  </CardAction>
                ) : null}
              </CardHeader>
              <CardContent className="space-y-2.5">
                {summary.courses.length === 0 ? (
                  <DashboardSectionEmpty
                    icon={BookOpenIcon}
                    tone="info"
                    title="No course attendance recorded"
                    description={
                      hasFilters
                        ? "No finalized lecture attendance matches the selected filters."
                        : "Course-wise lecture summaries will appear once attendance is finalized."
                    }
                    action={
                      hasFilters ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleClearFilters}
                        >
                          Reset filters
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  summary.courses.map((course) => (
                    <AttendanceBreakdownItem
                      key={course.id}
                      group={course}
                      kind="course"
                      href={`/learn/attendance/lectures?course=${encodeURIComponent(course.id)}`}
                    />
                  ))
                )}
              </CardContent>
            </Card>

            {/* Subjects */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div
                    className="flex size-8 items-center justify-center rounded-lg bg-purple-soft text-purple-soft-foreground"
                    aria-hidden="true"
                  >
                    <LayersIcon className="size-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base">By Subject</CardTitle>
                    <CardDescription className="text-xs">
                      Lecture attendance grouped by subject
                    </CardDescription>
                  </div>
                </div>
                {summary.subjects.length > 0 ? (
                  <CardAction>
                    <Link
                      href={`/learn/attendance/breakdown${courseQuerySuffix}`}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>View all</span>
                      <ArrowRightIcon className="size-3" aria-hidden="true" />
                    </Link>
                  </CardAction>
                ) : null}
              </CardHeader>
              <CardContent className="space-y-2.5">
                {summary.subjects.length === 0 ? (
                  <DashboardSectionEmpty
                    icon={LayersIcon}
                    tone="purple"
                    title="No subject attendance recorded"
                    description={
                      hasFilters
                        ? "No finalized subject attendance matches the selected filters."
                        : "Subject-wise summaries appear once lectures linked to subjects are finalized."
                    }
                  />
                ) : (
                  summary.subjects.slice(0, 6).map((subject) => (
                    <AttendanceBreakdownItem
                      key={subject.id}
                      group={subject}
                      kind="subject"
                      href={`/learn/attendance/lectures?subject=${encodeURIComponent(subject.id)}${selectedCourseId ? `&course=${encodeURIComponent(selectedCourseId)}` : ""}`}
                    />
                  ))
                )}
                {summary.subjects.length > 6 ? (
                  <div className="pt-1 text-center">
                    <Link
                      href={`/learn/attendance/breakdown${courseQuerySuffix}`}
                      className={buttonVariants({
                        variant: "secondary",
                        size: "sm",
                      })}
                    >
                      <span>
                        View all {summary.subjects.length} subjects
                      </span>
                      <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
