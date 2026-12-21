"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  BookOpenIcon,
  CalendarClockIcon,
  InfoIcon,
  LayersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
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
import { formatEnrollmentStatus } from "@/features/learn/utils"
import { AttendanceBreakdownItem } from "@/features/attendance/components/attendance-breakdown-card"
import { AttendanceSubnav } from "@/features/attendance/components/attendance-subnav"
import { useAttendanceSummary } from "@/features/attendance/hooks/use-attendance-data"
import {
  getUniqueCourseOptions,
  isValidIsoDate,
  mapAttendanceError,
  resolveSafeTimeZone,
} from "@/features/attendance/utils"

export function AttendanceBreakdownView() {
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

  const enrollmentByCourseId = React.useMemo(() => {
    const map = new Map<
      string,
      { branchNames: string[]; statuses: string[]; batchCount: number }
    >()
    for (const enrollment of enrollments) {
      const courseId = enrollment.course?.id
      if (!courseId) {
        continue
      }
      const existing = map.get(courseId) ?? {
        branchNames: [],
        statuses: [],
        batchCount: 0,
      }
      if (
        enrollment.branch?.name &&
        !existing.branchNames.includes(enrollment.branch.name)
      ) {
        existing.branchNames.push(enrollment.branch.name)
      }
      if (!existing.statuses.includes(enrollment.status)) {
        existing.statuses.push(enrollment.status)
      }
      existing.batchCount += enrollment.batches.length
      map.set(courseId, existing)
    }
    return map
  }, [enrollments])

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

  const coursesWithAttendance = React.useMemo(() => {
    const set = new Set<string>()
    for (const group of summary?.courses ?? []) {
      set.add(group.id)
    }
    return set
  }, [summary?.courses])

  // Show enrolled courses that don't have finalized lecture attendance yet
  // so multi-course students see every enrollment accurately (with no inferred 0%).
  const enrolledWithoutRecords = React.useMemo(() => {
    return enrollments.filter((enrollment) => {
      const courseId = enrollment.course?.id
      if (!courseId) {
        return false
      }
      if (selectedCourseId && courseId !== selectedCourseId) {
        return false
      }
      return !coursesWithAttendance.has(courseId)
    })
  }, [enrollments, selectedCourseId, coursesWithAttendance])

  const handleClearFilters = () => {
    setSelectedCourseId("")
    setFromDate("")
    setToDate("")
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Courses & Subjects Attendance"
        subtitle={`Authoritative lecture attendance breakdowns (${timeZone})`}
      />

      <AttendanceSubnav />

      {/* Filter Card */}
      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="attendance-breakdown-course" className="text-xs">
                Course
              </Label>
              <select
                id="attendance-breakdown-course"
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
              <Label htmlFor="attendance-breakdown-from" className="text-xs">
                From date
              </Label>
              <Input
                id="attendance-breakdown-from"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="attendance-breakdown-to" className="text-xs">
                To date
              </Label>
              <Input
                id="attendance-breakdown-to"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              {hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearFilters}
                  className="w-full sm:w-auto"
                >
                  Clear filters
                </Button>
              ) : null}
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

      {summaryQuery.isLoading ? (
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4">
              <DashboardSectionSkeleton rows={3} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <DashboardSectionSkeleton rows={3} />
            </CardContent>
          </Card>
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
              icon={BookOpenIcon}
              tone="info"
              title="No breakdown data available"
              description="Attendance breakdowns appear once finalized lecture attendance is recorded."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Course-wise Breakdown */}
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
                  <CardTitle className="text-base">
                    Course-wise Attendance
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Lecture attendance grouped by enrolled course (supports
                    multiple enrollments)
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.courses.length === 0 ? (
                <DashboardSectionEmpty
                  icon={BookOpenIcon}
                  tone="info"
                  title="No finalized course lecture attendance"
                  description={
                    hasFilters
                      ? "No finalized course attendance matches the selected filters."
                      : "Once your institute finalizes lecture attendance for your enrolled courses, it will appear here."
                  }
                />
              ) : (
                summary.courses.map((course) => {
                  const meta = enrollmentByCourseId.get(course.id)
                  const subtitleParts = [
                    `${course.total_sessions} recorded ${course.total_sessions === 1 ? "lecture" : "lectures"}`,
                  ]
                  if (meta?.branchNames.length) {
                    subtitleParts.push(meta.branchNames.join(", "))
                  }
                  if (meta?.batchCount) {
                    subtitleParts.push(
                      `${meta.batchCount} ${meta.batchCount === 1 ? "batch assignment" : "batch assignments"}`
                    )
                  }

                  return (
                    <div key={course.id} className="space-y-1.5">
                      <AttendanceBreakdownItem
                        group={course}
                        kind="course"
                        subtitle={subtitleParts.join(" · ")}
                        href={`/learn/attendance/lectures?course=${encodeURIComponent(course.id)}`}
                        showDetailedStatus
                      />
                      <div className="flex flex-wrap items-center gap-2 pl-1 text-xs text-muted-foreground">
                        <Link
                          href={`/learn/courses/${encodeURIComponent(course.id)}`}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <span>Course details</span>
                        </Link>
                        <span aria-hidden="true">·</span>
                        <Link
                          href={`/learn/attendance/daily?course=${encodeURIComponent(course.id)}`}
                          className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground hover:underline"
                        >
                          <CalendarClockIcon
                            className="size-3"
                            aria-hidden="true"
                          />
                          <span>Daily attendance</span>
                        </Link>
                      </div>
                    </div>
                  )
                })
              )}

              {/* Enrolled courses with zero finalized records so far */}
              {enrolledWithoutRecords.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Enrolled courses without recorded lecture attendance
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {enrolledWithoutRecords.map((enrollment) => {
                      const course = enrollment.course
                      if (!course) {
                        return null
                      }
                      const statusMeta = formatEnrollmentStatus(
                        enrollment.status
                      )
                      return (
                        <div
                          key={enrollment.enrollment_id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {course.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {course.code}
                              {enrollment.branch
                                ? ` · ${enrollment.branch.name}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <Badge
                              variant={statusMeta.variant}
                              className="px-2 py-0.5 text-[10px] capitalize"
                            >
                              {statusMeta.label}
                            </Badge>
                            <Link
                              href={`/learn/courses/${encodeURIComponent(course.id)}`}
                              className={buttonVariants({
                                variant: "ghost",
                                size: "xs",
                              })}
                            >
                              View
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Subject-wise Breakdown */}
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
                  <CardTitle className="text-base">
                    Subject-wise Attendance
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Recorded lecture counts and status breakdowns per subject
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {summary.subjects.length === 0 ? (
                <DashboardSectionEmpty
                  icon={LayersIcon}
                  tone="purple"
                  title="No finalized subject attendance"
                  description={
                    hasFilters
                      ? "No subject attendance records match the selected filters."
                      : "Subject-wise summaries appear once lectures linked to subjects are finalized."
                  }
                />
              ) : (
                summary.subjects.map((subject) => (
                  <AttendanceBreakdownItem
                    key={subject.id}
                    group={subject}
                    kind="subject"
                    href={`/learn/attendance/lectures?subject=${encodeURIComponent(subject.id)}${selectedCourseId ? `&course=${encodeURIComponent(selectedCourseId)}` : ""}`}
                    showDetailedStatus
                  />
                ))
              )}
            </CardContent>
          </Card>

          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            <InfoIcon
              className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Percentages are calculated by the backend from finalized lecture
              attendance (present and late count as attended; excused entries,
              unrecorded sessions, and cancelled lectures are excluded from the
              denominator).
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
