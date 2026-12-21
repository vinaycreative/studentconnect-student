"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  CalendarClockIcon,
  CalendarDaysIcon,
  CalendarOffIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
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
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { LearnSectionTabs } from "@/features/learn/components/learn-section-tabs"
import { LectureDetailPanel } from "@/features/learn/components/lecture-detail-panel"
import { LectureRow } from "@/features/learn/components/lecture-row"
import {
  useStudentCourses,
  useStudentHolidays,
  useStudentLectures,
} from "@/features/learn/hooks/use-learn-data"
import type { LectureItem } from "@/features/learn/types"
import {
  addIsoDays,
  formatDateRange,
  formatDayOfWeekShort,
  formatInstituteDate,
  getDayOfWeekFromIsoDate,
  getHolidaysForDate,
  getInstituteTodayIsoDate,
  getIsoWeekRange,
  getUniqueCourseOptions,
  groupLecturesByDate,
  isValidIsoDate,
  mapLearnError,
  resolveSafeTimeZone,
} from "@/features/learn/utils"
import { cn } from "@/lib/utils"

type ScheduleMode = "today" | "upcoming" | "weekly"

export function LectureScheduleView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const initialCourse = searchParams.get("course") ?? ""
  const initialBatch = searchParams.get("batch") ?? ""
  const initialDateParam = searchParams.get("date") ?? ""

  const baseTimeZone = resolveSafeTimeZone(institute?.timezone)
  const todayIso = React.useMemo(
    () => getInstituteTodayIsoDate(baseTimeZone),
    [baseTimeZone]
  )

  const [mode, setMode] = React.useState<ScheduleMode>("today")
  const [anchorDate, setAnchorDate] = React.useState<string>(() =>
    isValidIsoDate(initialDateParam) ? initialDateParam : todayIso
  )
  const [selectedCourseId, setSelectedCourseId] =
    React.useState<string>(initialCourse)
  const [selectedBatchId, setSelectedBatchId] =
    React.useState<string>(initialBatch)
  const [selectedLecture, setSelectedLecture] =
    React.useState<LectureItem | null>(null)

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const coursesQuery = useStudentCourses(activeInstituteId, canQuery)

  const enrollments = React.useMemo(
    () => coursesQuery.data ?? [],
    [coursesQuery.data]
  )
  const courseOptions = React.useMemo(
    () => getUniqueCourseOptions(enrollments),
    [enrollments]
  )

  const batchOptions = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string; code: string }>()
    for (const enrollment of enrollments) {
      if (selectedCourseId && enrollment.course?.id !== selectedCourseId) {
        continue
      }
      for (const assignment of enrollment.batches) {
        if (assignment.batch) {
          map.set(assignment.batch.id, {
            id: assignment.batch.id,
            name: assignment.batch.name,
            code: assignment.batch.code,
          })
        }
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [enrollments, selectedCourseId])

  const weekRange = React.useMemo(
    () => getIsoWeekRange(anchorDate),
    [anchorDate]
  )
  const weekDays = weekRange.days

  // Day and Weekly modes share the week query range so tapping days in the
  // strip reuses the cache with zero duplicate requests and shows accurate dots.
  const effectiveRange = React.useMemo(() => {
    if (mode === "upcoming") {
      return { from_date: anchorDate, to_date: addIsoDays(anchorDate, 13) }
    }
    return { from_date: weekRange.from_date, to_date: weekRange.to_date }
  }, [mode, anchorDate, weekRange])

  const lectureFilters = React.useMemo(
    () => ({
      from_date: effectiveRange.from_date,
      to_date: effectiveRange.to_date,
      course_id: selectedCourseId || undefined,
      batch_id: selectedBatchId || undefined,
    }),
    [effectiveRange, selectedCourseId, selectedBatchId]
  )

  const lecturesQuery = useStudentLectures(
    activeInstituteId,
    lectureFilters,
    canQuery
  )
  const holidaysQuery = useStudentHolidays(
    activeInstituteId,
    {
      from_date: effectiveRange.from_date,
      to_date: effectiveRange.to_date,
      course_id: selectedCourseId || undefined,
    },
    canQuery
  )

  const effectiveTimeZone = lecturesQuery.data?.timezone ?? baseTimeZone
  const lectures = React.useMemo(
    () => lecturesQuery.data?.lectures ?? [],
    [lecturesQuery.data?.lectures]
  )
  const holidays = React.useMemo(
    () => holidaysQuery.data ?? [],
    [holidaysQuery.data]
  )

  const groupedLectures = React.useMemo(
    () => groupLecturesByDate(lectures, effectiveTimeZone),
    [lectures, effectiveTimeZone]
  )

  const handleShiftDate = (direction: -1 | 1) => {
    const step = mode === "today" ? 1 : mode === "weekly" ? 7 : 14
    setAnchorDate((prev) => addIsoDays(prev, direction * step))
  }

  const handleCourseChange = (nextCourseId: string) => {
    setSelectedCourseId(nextCourseId)
    setSelectedBatchId("")
  }

  const errorMeta = lecturesQuery.isError
    ? mapLearnError(lecturesQuery.error)
    : null

  const rangeLabel =
    mode === "today"
      ? (formatInstituteDate(anchorDate, effectiveTimeZone, {
          includeWeekday: true,
          includeYear: true,
        }) ?? anchorDate)
      : formatDateRange(
          effectiveRange.from_date,
          effectiveRange.to_date,
          effectiveTimeZone
        )

  const dayHolidays = getHolidaysForDate(anchorDate, holidays)
  const dayLectures = React.useMemo(
    () =>
      groupedLectures.find((bucket) => bucket.date === anchorDate)?.lectures ??
      [],
    [groupedLectures, anchorDate]
  )
  const hasActiveFilters = Boolean(selectedCourseId || selectedBatchId)

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Lecture Schedule"
        subtitle={`Actual scheduled lectures in institute timezone (${effectiveTimeZone})`}
      />

      {/* Controls Card */}
      <Card>
        <CardContent className="space-y-3.5 pt-4">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="inline-flex rounded-xl border border-border bg-surface-subtle p-1"
              role="tablist"
              aria-label="Schedule view mode"
            >
              {(
                [
                  { id: "today", label: "Day" },
                  { id: "upcoming", label: "Upcoming" },
                  { id: "weekly", label: "Weekly" },
                ] as const
              ).map((item) => {
                const active = mode === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(item.id)}
                    className={cn(
                      "min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                      active
                        ? "bg-card text-primary shadow-xs dark:shadow-none"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAnchorDate(todayIso)
                  if (mode === "upcoming") {
                    setMode("today")
                  }
                }}
              >
                Today
              </Button>
              <Link
                href={`/learn/timetable${selectedCourseId ? `?course=${encodeURIComponent(selectedCourseId)}` : ""}`}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Timetable</span>
              </Link>
            </div>
          </div>

          {/* Date Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle p-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleShiftDate(-1)}
              aria-label="Previous period"
            >
              <ChevronLeftIcon className="size-4" aria-hidden="true" />
            </Button>

            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2 px-1">
              <span className="truncate text-center text-sm font-semibold text-foreground tabular-nums">
                {rangeLabel}
              </span>
              <label className="sr-only" htmlFor="schedule-date-picker">
                Jump to date
              </label>
              <input
                id="schedule-date-picker"
                type="date"
                value={anchorDate}
                onChange={(event) => {
                  const value = event.target.value
                  if (isValidIsoDate(value)) {
                    setAnchorDate(value)
                  }
                }}
                className="h-8 rounded-lg border border-input bg-card px-2 text-xs text-foreground tabular-nums outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleShiftDate(1)}
              aria-label="Next period"
            >
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Button>
          </div>

          {/* Mobile-first Horizontal Week Strip (Day & Weekly modes) */}
          {mode !== "upcoming" ? (
            <div className="-mx-1 overflow-x-auto px-1 pb-0.5">
              <div className="grid min-w-[20rem] grid-cols-7 gap-1.5">
                {weekDays.map((isoDay) => {
                  const isSelected = isoDay === anchorDate
                  const isToday = isoDay === todayIso
                  const dayNum = Number(isoDay.slice(8, 10))
                  const dow = getDayOfWeekFromIsoDate(isoDay)
                  const hasHoliday = getHolidaysForDate(isoDay, holidays).length > 0
                  const hasLecture = groupedLectures.some(
                    (bucket) => bucket.date === isoDay
                  )

                  return (
                    <button
                      key={isoDay}
                      type="button"
                      onClick={() => setAnchorDate(isoDay)}
                      className={cn(
                        "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                        isSelected && mode === "today"
                          ? "border-primary bg-primary text-primary-foreground"
                          : isToday
                            ? "border-primary/40 bg-primary-soft text-primary-soft-foreground"
                            : "border-transparent bg-surface-subtle text-foreground hover:border-border hover:bg-card"
                      )}
                    >
                      <span
                        className={cn(
                          "text-[10px] font-medium",
                          isSelected && mode === "today"
                            ? "text-primary-foreground/85"
                            : "text-muted-foreground"
                        )}
                      >
                        {dow !== null ? formatDayOfWeekShort(dow) : ""}
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {dayNum}
                      </span>
                      <span className="flex h-1.5 items-center gap-1">
                        {hasLecture ? (
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              isSelected && mode === "today"
                                ? "bg-primary-foreground"
                                : "bg-primary"
                            )}
                            aria-hidden="true"
                          />
                        ) : null}
                        {hasHoliday ? (
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              isSelected && mode === "today"
                                ? "bg-warning-soft"
                                : "bg-warning"
                            )}
                            aria-hidden="true"
                          />
                        ) : null}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {/* Course & Batch Filters */}
          {courseOptions.length > 1 || batchOptions.length > 1 || hasActiveFilters ? (
            <div className="space-y-2 border-t border-border pt-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {courseOptions.length > 1 || selectedCourseId ? (
                  <div className="space-y-1">
                    <label
                      htmlFor="schedule-course-filter"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Course
                    </label>
                    <select
                      id="schedule-course-filter"
                      value={selectedCourseId}
                      onChange={(event) => handleCourseChange(event.target.value)}
                      className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      <option value="">All enrolled courses</option>
                      {courseOptions.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.name} ({course.code})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                {batchOptions.length > 1 || selectedBatchId ? (
                  <div className="space-y-1">
                    <label
                      htmlFor="schedule-batch-filter"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Batch
                    </label>
                    <select
                      id="schedule-batch-filter"
                      value={selectedBatchId}
                      onChange={(event) => setSelectedBatchId(event.target.value)}
                      className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      <option value="">All assigned batches</option>
                      {batchOptions.map((batch) => (
                        <option key={batch.id} value={batch.id}>
                          {batch.name} ({batch.code})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>
              {hasActiveFilters ? (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setSelectedCourseId("")
                      setSelectedBatchId("")
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Holidays Banner (if any overlap the displayed period) */}
      {(mode === "today" ? dayHolidays : holidays).length > 0 ? (
        <Card className="border-warning/30 bg-warning-soft/35">
          <CardContent className="space-y-2 py-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-warning-soft-foreground">
              <CalendarOffIcon className="size-3.5" aria-hidden="true" />
              <span>
                {mode === "today"
                  ? "Holiday on this date"
                  : "Holidays in this period"}
              </span>
            </p>
            <ul className="space-y-1.5">
              {(mode === "today" ? dayHolidays : holidays).map((holiday) => (
                <li
                  key={holiday.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-foreground">
                      {holiday.name}
                    </span>
                    {holiday.description ? (
                      <span className="ml-2 text-xs text-muted-foreground">
                        {holiday.description}
                      </span>
                    ) : null}
                  </div>
                  <Badge
                    variant="warning"
                    className="shrink-0 px-2 py-0.5 text-[11px] tabular-nums"
                  >
                    {formatDateRange(
                      holiday.start_date,
                      holiday.end_date,
                      effectiveTimeZone
                    )}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {/* Lectures List */}
      {lecturesQuery.isLoading ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void lecturesQuery.refetch()}
          isRetrying={lecturesQuery.isFetching}
        />
      ) : mode === "today" ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">{rangeLabel}</CardTitle>
                <CardDescription className="text-xs">
                  {anchorDate === todayIso
                    ? "Today's lectures"
                    : "Scheduled lectures"}
                </CardDescription>
              </div>
              <Badge variant="default" className="tabular-nums">
                {dayLectures.length}{" "}
                {dayLectures.length === 1 ? "lecture" : "lectures"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {dayLectures.length === 0 ? (
              <DashboardSectionEmpty
                icon={CalendarClockIcon}
                tone="primary"
                title={
                  dayHolidays.length > 0
                    ? "Holiday — no lectures scheduled"
                    : "No lectures scheduled"
                }
                description="No actual lecture occurrences exist for this date with the selected filters."
                action={
                  <Link
                    href="/learn/timetable"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "sm",
                    })}
                  >
                    Check Timetable
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-2.5">
                {dayLectures.map((lecture) => (
                  <LectureRow
                    key={lecture.id}
                    lecture={lecture}
                    timeZone={effectiveTimeZone}
                    onSelect={setSelectedLecture}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : mode === "weekly" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {weekDays.map((isoDay) => {
            const dayBucket = groupedLectures.find(
              (bucket) => bucket.date === isoDay
            )
            const dayLectures = dayBucket?.lectures ?? []
            const isoDayHolidays = getHolidaysForDate(isoDay, holidays)
            const isToday = isoDay === todayIso

            return (
              <Card
                key={isoDay}
                className={cn(isToday && "border-primary/40 ring-1 ring-primary/15")}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-sm font-semibold tabular-nums">
                        {formatInstituteDate(isoDay, effectiveTimeZone, {
                          includeWeekday: true,
                          includeYear: false,
                        }) ?? isoDay}
                      </CardTitle>
                      {isToday ? (
                        <Badge variant="solid" className="px-2 py-0.5 text-[10px]">
                          Today
                        </Badge>
                      ) : null}
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {dayLectures.length}{" "}
                      {dayLectures.length === 1 ? "lecture" : "lectures"}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {isoDayHolidays.map((holiday) => (
                    <div
                      key={holiday.id}
                      className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft/45 px-3 py-2 text-xs text-foreground"
                    >
                      <CalendarOffIcon
                        className="size-3.5 shrink-0 text-warning-soft-foreground"
                        aria-hidden="true"
                      />
                      <span className="font-medium">{holiday.name}</span>
                    </div>
                  ))}
                  {dayLectures.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-3 text-xs text-muted-foreground">
                      {isoDayHolidays.length > 0
                        ? "Holiday — no lectures scheduled."
                        : "No lectures scheduled."}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {dayLectures.map((lecture) => (
                        <LectureRow
                          key={lecture.id}
                          lecture={lecture}
                          timeZone={effectiveTimeZone}
                          onSelect={setSelectedLecture}
                        />
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : groupedLectures.length === 0 ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={CalendarClockIcon}
              tone="primary"
              title="No upcoming lectures"
              description={`No actual lecture occurrences are scheduled between ${rangeLabel}.`}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {groupedLectures.map((bucket) => {
            const bucketHolidays = getHolidaysForDate(bucket.date, holidays)
            const isToday = bucket.date === todayIso
            return (
              <Card key={bucket.date}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-sm font-semibold tabular-nums">
                        {formatInstituteDate(bucket.date, effectiveTimeZone, {
                          includeWeekday: true,
                          includeYear: true,
                        }) ?? bucket.date}
                      </CardTitle>
                      {isToday ? (
                        <Badge variant="solid" className="px-2 py-0.5 text-[10px]">
                          Today
                        </Badge>
                      ) : null}
                    </div>
                    <Badge variant="secondary" className="tabular-nums">
                      {bucket.lectures.length}{" "}
                      {bucket.lectures.length === 1 ? "lecture" : "lectures"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {bucketHolidays.map((holiday) => (
                    <div
                      key={holiday.id}
                      className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft/45 px-3 py-2 text-xs text-foreground"
                    >
                      <CalendarOffIcon
                        className="size-3.5 shrink-0 text-warning-soft-foreground"
                        aria-hidden="true"
                      />
                      <span className="font-medium">{holiday.name}</span>
                    </div>
                  ))}
                  <ul className="space-y-2">
                    {bucket.lectures.map((lecture) => (
                      <LectureRow
                        key={lecture.id}
                        lecture={lecture}
                        timeZone={effectiveTimeZone}
                        onSelect={setSelectedLecture}
                      />
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Explicit semantic boundary note */}
      <p className="flex items-start gap-2 px-1 text-xs text-muted-foreground">
        <InfoIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          Showing actual lecture occurrences only (not generated from the
          recurring timetable). Cancelled and rescheduled statuses reflect
          institute updates. Attendance is tracked separately and is never
          inferred from lecture status.
        </span>
      </p>

      <LectureDetailPanel
        lecture={selectedLecture}
        timeZone={effectiveTimeZone}
        onClose={() => setSelectedLecture(null)}
      />
    </div>
  )
}
