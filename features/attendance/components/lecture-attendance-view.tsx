"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  BookOpenIcon,
  CalendarClockIcon,
  CalendarIcon,
  ClipboardCheckIcon,
  ClockIcon,
  InfoIcon,
  LayersIcon,
  MapPinIcon,
  UserRoundIcon,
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
import {
  useStudentCourseDetail,
  useStudentCourses,
} from "@/features/learn/hooks/use-learn-data"
import { DEFAULT_LECTURE_PAGE_LIMIT } from "@/features/attendance/api"
import { AttendancePaginationBar } from "@/features/attendance/components/attendance-pagination"
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge"
import { AttendanceSubnav } from "@/features/attendance/components/attendance-subnav"
import {
  useAttendanceSummary,
  useLectureAttendance,
} from "@/features/attendance/hooks/use-attendance-data"
import type { AttendanceRecord } from "@/features/attendance/types"
import {
  formatInstituteDate,
  formatLectureTimeRange,
  getUniqueCourseOptions,
  isValidIsoDate,
  mapAttendanceError,
  resolveSafeTimeZone,
} from "@/features/attendance/utils"

export function LectureAttendanceView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const initialCourse = searchParams.get("course") ?? ""
  const initialBatch = searchParams.get("batch") ?? ""
  const initialSubject = searchParams.get("subject") ?? ""
  const initialFrom = searchParams.get("from_date") ?? ""
  const initialTo = searchParams.get("to_date") ?? ""

  const [selectedCourseId, setSelectedCourseId] = React.useState(initialCourse)
  const [selectedBatchId, setSelectedBatchId] = React.useState(initialBatch)
  const [selectedSubjectId, setSelectedSubjectId] =
    React.useState(initialSubject)
  const [fromDate, setFromDate] = React.useState(
    isValidIsoDate(initialFrom) ? initialFrom : ""
  )
  const [toDate, setToDate] = React.useState(
    isValidIsoDate(initialTo) ? initialTo : ""
  )
  const [offset, setOffset] = React.useState(0)

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const baseTimeZone = resolveSafeTimeZone(institute?.timezone)
  const hasInvalidRange = Boolean(fromDate && toDate && fromDate > toDate)

  const coursesQuery = useStudentCourses(activeInstituteId, canQuery)
  const courseDetailQuery = useStudentCourseDetail(
    activeInstituteId,
    selectedCourseId || null,
    canQuery && Boolean(selectedCourseId)
  )
  // Load summary subjects so the Subject filter works even across multiple courses
  // when no single course is selected.
  const summarySubjectsQuery = useAttendanceSummary(
    activeInstituteId,
    {
      course_id: selectedCourseId || undefined,
    },
    canQuery
  )

  const enrollments = React.useMemo(
    () => coursesQuery.data ?? [],
    [coursesQuery.data]
  )
  const courseOptions = React.useMemo(
    () => getUniqueCourseOptions(enrollments),
    [enrollments]
  )

  const batchOptions = React.useMemo(() => {
    const map = new Map<string, { id: string; code: string; name: string }>()
    for (const enrollment of enrollments) {
      if (selectedCourseId && enrollment.course?.id !== selectedCourseId) {
        continue
      }
      for (const assignment of enrollment.batches) {
        if (assignment.batch) {
          map.set(assignment.batch.id, {
            id: assignment.batch.id,
            code: assignment.batch.code,
            name: assignment.batch.name,
          })
        }
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [enrollments, selectedCourseId])

  const subjectOptions = React.useMemo(() => {
    const map = new Map<
      string,
      { id: string; code: string | null; name: string }
    >()
    for (const subject of courseDetailQuery.data?.subjects ?? []) {
      map.set(subject.id, {
        id: subject.id,
        code: subject.code,
        name: subject.name,
      })
    }
    for (const subject of summarySubjectsQuery.data?.subjects ?? []) {
      if (!map.has(subject.id)) {
        map.set(subject.id, {
          id: subject.id,
          code: subject.code ?? null,
          name: subject.name,
        })
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [courseDetailQuery.data?.subjects, summarySubjectsQuery.data?.subjects])

  const lectureFilters = React.useMemo(
    () => ({
      course_id: selectedCourseId || undefined,
      batch_id: selectedBatchId || undefined,
      subject_id: selectedSubjectId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      limit: DEFAULT_LECTURE_PAGE_LIMIT,
      offset,
    }),
    [
      selectedCourseId,
      selectedBatchId,
      selectedSubjectId,
      fromDate,
      toDate,
      offset,
    ]
  )

  const lecturesQuery = useLectureAttendance(
    activeInstituteId,
    lectureFilters,
    canQuery && !hasInvalidRange
  )

  const effectiveTimeZone = lecturesQuery.data?.timezone ?? baseTimeZone
  const records = lecturesQuery.data?.attendance ?? []
  const pagination = lecturesQuery.data?.pagination ?? {
    total: 0,
    limit: DEFAULT_LECTURE_PAGE_LIMIT,
    offset: 0,
  }
  const errorMeta = lecturesQuery.isError
    ? mapAttendanceError(lecturesQuery.error)
    : null

  const hasFilters = Boolean(
    selectedCourseId ||
      selectedBatchId ||
      selectedSubjectId ||
      fromDate ||
      toDate
  )

  const handleClearFilters = () => {
    setSelectedCourseId("")
    setSelectedBatchId("")
    setSelectedSubjectId("")
    setFromDate("")
    setToDate("")
    setOffset(0)
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Lecture Attendance"
        subtitle={`Finalized lecture-by-lecture attendance history (${effectiveTimeZone})`}
      />

      <AttendanceSubnav />

      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="lecture-att-course" className="text-xs">
                Course
              </Label>
              <select
                id="lecture-att-course"
                value={selectedCourseId}
                onChange={(event) => {
                  setSelectedCourseId(event.target.value)
                  setSelectedBatchId("")
                  setSelectedSubjectId("")
                  setOffset(0)
                }}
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
              <Label htmlFor="lecture-att-batch" className="text-xs">
                Batch (incl. historical)
              </Label>
              <select
                id="lecture-att-batch"
                value={selectedBatchId}
                onChange={(event) => {
                  setSelectedBatchId(event.target.value)
                  setOffset(0)
                }}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="">All assigned batches</option>
                {batchOptions.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name} ({batch.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lecture-att-subject" className="text-xs">
                Subject
              </Label>
              <select
                id="lecture-att-subject"
                value={selectedSubjectId}
                onChange={(event) => {
                  setSelectedSubjectId(event.target.value)
                  setOffset(0)
                }}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="">All subjects</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                    {subject.code ? ` (${subject.code})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lecture-att-from" className="text-xs">
                From date
              </Label>
              <Input
                id="lecture-att-from"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => {
                  setFromDate(event.target.value)
                  setOffset(0)
                }}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lecture-att-to" className="text-xs">
                To date
              </Label>
              <Input
                id="lecture-att-to"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => {
                  setToDate(event.target.value)
                  setOffset(0)
                }}
                className="tabular-nums"
              />
            </div>

            <div className="flex items-end">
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
                <p className="pb-2.5 text-xs text-muted-foreground">
                  Respects historical batch assignment windows.
                </p>
              )}
            </div>
          </div>

          {hasInvalidRange ? (
            <p
              role="alert"
              className="text-xs font-medium text-error-soft-foreground"
            >
              Start date must be on or before end date.
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
        <span className="inline-flex items-start gap-2">
          <InfoIcon
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>
            Cancelled lectures and unrecorded sessions are excluded and are
            never counted as absences. Status filtering is not provided by this
            backend endpoint.
          </span>
        </span>
        <Link
          href={`/learn/schedule${selectedCourseId ? `?course=${encodeURIComponent(selectedCourseId)}` : ""}`}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
        >
          <CalendarClockIcon className="size-3.5" aria-hidden="true" />
          <span>View schedule</span>
        </Link>
      </div>

      {/* Results Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Attendance Records</CardTitle>
              <CardDescription className="text-xs tabular-nums">
                {lecturesQuery.isLoading
                  ? "Loading finalized lecture records..."
                  : `${pagination.total} ${pagination.total === 1 ? "record" : "records"} found`}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {lecturesQuery.isLoading ? (
            <DashboardSectionSkeleton rows={4} />
          ) : errorMeta ? (
            <DashboardSectionError
              title={errorMeta.title}
              message={errorMeta.message}
              retryable={errorMeta.retryable}
              onRetry={() => void lecturesQuery.refetch()}
              isRetrying={lecturesQuery.isFetching}
            />
          ) : records.length === 0 ? (
            <DashboardSectionEmpty
              icon={ClipboardCheckIcon}
              tone="primary"
              title="No lecture attendance records found"
              description={
                hasFilters
                  ? "No finalized lecture attendance matches your current filters. Try clearing or adjusting the date range."
                  : "Finalized lecture attendance records will appear here once marked by your institute."
              }
              action={
                hasFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearFilters}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <Link
                    href="/learn/schedule"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "sm",
                    })}
                  >
                    Lecture Schedule
                  </Link>
                )
              }
            />
          ) : (
            <div className="space-y-2.5">
              {records.map((record) => (
                <LectureAttendanceRow
                  key={record.id}
                  record={record}
                  timeZone={effectiveTimeZone}
                />
              ))}
            </div>
          )}

          {!errorMeta && !lecturesQuery.isLoading ? (
            <AttendancePaginationBar
              pagination={pagination}
              itemCount={records.length}
              isFetching={lecturesQuery.isFetching}
              onPageChange={(nextOffset) => setOffset(nextOffset)}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function LectureAttendanceRow({
  record,
  timeZone,
}: {
  record: AttendanceRecord
  timeZone: string
}) {
  const lecture = record.lecture
  const heading =
    lecture?.subject?.name ??
    lecture?.title ??
    record.course?.name ??
    "Lecture Session"
  const secondaryTitle =
    lecture?.subject?.name &&
    lecture.title &&
    lecture.title !== lecture.subject.name
      ? lecture.title
      : null

  const dateLabel =
    formatInstituteDate(
      lecture?.starts_at ?? record.attendance_date,
      timeZone,
      { includeWeekday: true, includeYear: true }
    ) ?? record.attendance_date
  const timeRange = lecture
    ? formatLectureTimeRange(lecture.starts_at, lecture.ends_at, timeZone)
    : null

  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-3.5 transition-colors hover:border-primary/25">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold leading-snug text-foreground">
              {heading}
            </h3>
            {lecture?.subject?.code ? (
              <Badge
                variant="outline"
                className="px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
              >
                {lecture.subject.code}
              </Badge>
            ) : null}
          </div>

          {secondaryTitle ? (
            <p className="text-xs text-muted-foreground">{secondaryTitle}</p>
          ) : null}
        </div>

        <AttendanceStatusBadge status={record.status} />
      </div>

      <div className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-border/70 pt-2.5 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
        <span className="inline-flex min-w-0 items-center gap-1.5 tabular-nums">
          <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{dateLabel}</span>
        </span>

        {timeRange ? (
          <span className="inline-flex min-w-0 items-center gap-1.5 tabular-nums">
            <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{timeRange}</span>
          </span>
        ) : null}

        <span className="inline-flex min-w-0 items-center gap-1.5">
          <UserRoundIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {lecture?.faculty?.name || "Faculty not listed"}
          </span>
        </span>

        <span className="inline-flex min-w-0 items-center gap-1.5">
          <BookOpenIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {record.course?.name ?? "Enrolled course"}
          </span>
        </span>

        <span className="inline-flex min-w-0 items-center gap-1.5">
          <LayersIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {record.batch.name} ({record.batch.code})
          </span>
        </span>

        {lecture?.location ? (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPinIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{lecture.location.name}</span>
          </span>
        ) : null}
      </div>
    </div>
  )
}
