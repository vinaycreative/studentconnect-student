"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Building2Icon,
  CalendarDaysIcon,
  CalendarOffIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  InfoIcon,
  LogInIcon,
  LogOutIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  useStudentCourses,
  useStudentHolidays,
} from "@/features/learn/hooks/use-learn-data"
import { DEFAULT_DAILY_PAGE_LIMIT } from "@/features/attendance/api"
import { AttendancePaginationBar } from "@/features/attendance/components/attendance-pagination"
import {
  AttendanceStatusBadge,
  DayStateBadge,
} from "@/features/attendance/components/attendance-status-badge"
import { AttendanceSubnav } from "@/features/attendance/components/attendance-subnav"
import { useDailyAttendance } from "@/features/attendance/hooks/use-attendance-data"
import type { AttendanceRecord } from "@/features/attendance/types"
import {
  buildMonthCalendarGrid,
  CALENDAR_WEEKDAYS,
  formatAttendanceStatus,
  formatInstituteDate,
  formatInstituteTime,
  formatMonthLabel,
  formatVisitStatus,
  getHolidaysForDate,
  getInstituteTodayIsoDate,
  getMonthDateRange,
  getUniqueCourseOptions,
  getYearMonthFromIsoDate,
  groupRecordsByDate,
  isValidIsoDate,
  isValidYearMonth,
  mapAttendanceError,
  resolveSafeTimeZone,
  shiftYearMonth,
} from "@/features/attendance/utils"
import { cn } from "@/lib/utils"

export function DailyAttendanceView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const baseTimeZone = resolveSafeTimeZone(institute?.timezone)
  const todayIso = React.useMemo(
    () => getInstituteTodayIsoDate(baseTimeZone),
    [baseTimeZone]
  )
  const currentYearMonth = getYearMonthFromIsoDate(todayIso)

  const initialCourse = searchParams.get("course") ?? ""
  const initialDate = searchParams.get("date") ?? ""
  const initialMonth = searchParams.get("month") ?? ""

  const [activeMonth, setActiveMonth] = React.useState<string>(() => {
    if (isValidYearMonth(initialMonth)) {
      return initialMonth
    }
    if (isValidIsoDate(initialDate)) {
      return getYearMonthFromIsoDate(initialDate)
    }
    return currentYearMonth
  })
  const [selectedDate, setSelectedDate] = React.useState<string | null>(() =>
    isValidIsoDate(initialDate) ? initialDate : null
  )
  const [selectedCourseId, setSelectedCourseId] = React.useState(initialCourse)
  const [offset, setOffset] = React.useState(0)

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const monthRange = React.useMemo(
    () => getMonthDateRange(activeMonth),
    [activeMonth]
  )
  const calendarCells = React.useMemo(
    () => buildMonthCalendarGrid(activeMonth),
    [activeMonth]
  )

  const coursesQuery = useStudentCourses(activeInstituteId, canQuery)
  const enrollments = React.useMemo(
    () => coursesQuery.data ?? [],
    [coursesQuery.data]
  )
  const courseOptions = React.useMemo(
    () => getUniqueCourseOptions(enrollments),
    [enrollments]
  )

  const dailyFilters = React.useMemo(
    () => ({
      from_date: monthRange.from_date,
      to_date: monthRange.to_date,
      course_id: selectedCourseId || undefined,
      limit: DEFAULT_DAILY_PAGE_LIMIT,
      offset,
    }),
    [monthRange.from_date, monthRange.to_date, selectedCourseId, offset]
  )

  const dailyQuery = useDailyAttendance(
    activeInstituteId,
    dailyFilters,
    canQuery
  )
  const holidaysQuery = useStudentHolidays(
    activeInstituteId,
    {
      from_date: monthRange.from_date,
      to_date: monthRange.to_date,
      course_id: selectedCourseId || undefined,
    },
    canQuery
  )

  const effectiveTimeZone = dailyQuery.data?.timezone ?? baseTimeZone
  const records = React.useMemo(
    () => dailyQuery.data?.attendance ?? [],
    [dailyQuery.data?.attendance]
  )
  const pagination = dailyQuery.data?.pagination ?? {
    total: 0,
    limit: DEFAULT_DAILY_PAGE_LIMIT,
    offset: 0,
  }
  const holidays = React.useMemo(
    () => holidaysQuery.data ?? [],
    [holidaysQuery.data]
  )

  const recordsByDate = React.useMemo(
    () => groupRecordsByDate(records),
    [records]
  )

  const effectiveTodayIso = React.useMemo(
    () => getInstituteTodayIsoDate(effectiveTimeZone),
    [effectiveTimeZone]
  )

  const handleShiftMonth = (delta: number) => {
    setActiveMonth((prev) => shiftYearMonth(prev, delta))
    setSelectedDate(null)
    setOffset(0)
  }

  const handleJumpToday = () => {
    setActiveMonth(getYearMonthFromIsoDate(effectiveTodayIso))
    setSelectedDate(effectiveTodayIso)
    setOffset(0)
  }

  const handleDateFilterChange = (nextDate: string) => {
    if (!nextDate) {
      setSelectedDate(null)
      return
    }
    if (!isValidIsoDate(nextDate)) {
      return
    }
    const nextMonth = getYearMonthFromIsoDate(nextDate)
    if (nextMonth !== activeMonth) {
      setActiveMonth(nextMonth)
      setOffset(0)
    }
    setSelectedDate(nextDate)
  }

  const handleCourseChange = (nextCourseId: string) => {
    setSelectedCourseId(nextCourseId)
    setOffset(0)
  }

  const errorMeta = dailyQuery.isError
    ? mapAttendanceError(dailyQuery.error)
    : null

  const selectedDateRecords = selectedDate
    ? (recordsByDate.get(selectedDate) ?? [])
    : []
  const selectedDateHolidays = selectedDate
    ? getHolidaysForDate(selectedDate, holidays)
    : []
  const selectedDateIsFuture = selectedDate
    ? selectedDate > effectiveTodayIso
    : false

  const displayedHistory = selectedDate ? selectedDateRecords : records
  const hasTruncatedMonth = pagination.total > records.length

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Daily Attendance"
        subtitle={`Monthly calendar and check-in history (${effectiveTimeZone})`}
      />

      <AttendanceSubnav />

      {/* Controls Card */}
      <Card>
        <CardContent className="space-y-3.5 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => handleShiftMonth(-1)}
                aria-label="Previous month"
                className="min-h-10 min-w-10"
              >
                <ChevronLeftIcon className="size-4" aria-hidden="true" />
              </Button>
              <span className="min-w-36 text-center text-sm font-semibold text-foreground tabular-nums">
                {formatMonthLabel(activeMonth)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => handleShiftMonth(1)}
                aria-label="Next month"
                className="min-h-10 min-w-10"
              >
                <ChevronRightIcon className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleJumpToday}
                className="min-h-9"
              >
                Today
              </Button>
              {selectedDate ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDate(null)}
                  className="min-h-9 text-xs"
                >
                  Show full month
                </Button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="daily-attendance-course" className="text-xs">
                Course
              </Label>
              <select
                id="daily-attendance-course"
                value={selectedCourseId}
                onChange={(event) => handleCourseChange(event.target.value)}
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
              <Label htmlFor="daily-attendance-date" className="text-xs">
                Jump to / filter date
              </Label>
              <Input
                id="daily-attendance-date"
                type="date"
                value={selectedDate ?? ""}
                onChange={(event) => handleDateFilterChange(event.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void dailyQuery.refetch()}
          isRetrying={dailyQuery.isFetching}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
          {/* Monthly Calendar Card */}
          <Card className="xl:col-span-7">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    {formatMonthLabel(activeMonth)}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Select any day to inspect finalized daily attendance and
                    check-in details
                  </CardDescription>
                </div>
                {hasTruncatedMonth ? (
                  <Badge variant="warning" className="text-[11px]">
                    Page {Math.floor(offset / DEFAULT_DAILY_PAGE_LIMIT) + 1} of{" "}
                    {Math.ceil(pagination.total / DEFAULT_DAILY_PAGE_LIMIT)}
                  </Badge>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Weekday headers */}
              <div
                className="grid grid-cols-7 gap-1 sm:gap-1.5"
                aria-hidden="true"
              >
                {CALENDAR_WEEKDAYS.map((weekday) => (
                  <div
                    key={weekday}
                    className="py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    {weekday}
                  </div>
                ))}
              </div>

              {dailyQuery.isLoading ? (
                <div
                  className="grid grid-cols-7 gap-1 sm:gap-1.5"
                  role="status"
                  aria-label="Loading monthly attendance calendar"
                >
                  {Array.from({ length: 35 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-12 animate-pulse rounded-xl bg-muted sm:h-14"
                    />
                  ))}
                </div>
              ) : (
                <div
                  className="grid grid-cols-7 gap-1 sm:gap-1.5"
                  role="grid"
                  aria-label={`${formatMonthLabel(activeMonth)} attendance calendar`}
                >
                  {calendarCells.map((cell, index) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${index}`}
                          className="h-12 sm:h-14"
                          aria-hidden="true"
                        />
                      )
                    }

                    const dayRecords = recordsByDate.get(cell.isoDate) ?? []
                    const dayHolidays = getHolidaysForDate(
                      cell.isoDate,
                      holidays
                    )
                    const isToday = cell.isoDate === effectiveTodayIso
                    const isFuture = cell.isoDate > effectiveTodayIso
                    const isSelected = cell.isoDate === selectedDate
                    const hasRecords = dayRecords.length > 0
                    const primaryStatus = hasRecords
                      ? dayRecords[0]!.status
                      : null
                    const statusMeta = primaryStatus
                      ? formatAttendanceStatus(primaryStatus)
                      : null
                    const uniqueStatuses = [
                      ...new Set(dayRecords.map((r) => r.status)),
                    ]
                    const isHoliday = dayHolidays.length > 0

                    const ariaStateParts = [
                      formatInstituteDate(cell.isoDate, effectiveTimeZone, {
                        includeWeekday: true,
                        includeYear: true,
                      }) ?? cell.isoDate,
                    ]
                    if (isToday) ariaStateParts.push("Today")
                    if (isHoliday) {
                      ariaStateParts.push(
                        `Holiday: ${dayHolidays.map((h) => h.name).join(", ")}`
                      )
                    }
                    if (hasRecords) {
                      ariaStateParts.push(
                        dayRecords
                          .map((r) => formatAttendanceStatus(r.status).label)
                          .join(", ")
                      )
                    } else if (isFuture) {
                      ariaStateParts.push("Future date")
                    } else if (!isHoliday) {
                      ariaStateParts.push("Unrecorded")
                    }

                    return (
                      <button
                        key={cell.isoDate}
                        type="button"
                        onClick={() =>
                          setSelectedDate((prev) =>
                            prev === cell.isoDate ? null : cell.isoDate
                          )
                        }
                        aria-pressed={isSelected}
                        aria-label={ariaStateParts.join(", ")}
                        className={cn(
                          "relative flex h-12 flex-col items-center justify-center gap-1 rounded-xl border text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-14",
                          hasRecords && statusMeta
                            ? statusMeta.cellClass
                            : isHoliday
                              ? "border-primary/25 bg-primary-soft/65 text-primary-soft-foreground"
                              : isFuture
                                ? "border-dashed border-border/80 bg-transparent text-muted-foreground/70 hover:border-border hover:bg-surface-subtle"
                                : "border-border/70 bg-surface-subtle/60 text-foreground hover:border-primary/30 hover:bg-surface-subtle",
                          isSelected &&
                            "ring-2 ring-primary ring-offset-1 ring-offset-card",
                          isToday && !isSelected && "border-primary font-bold"
                        )}
                      >
                        <span
                          className={cn(
                            "text-xs font-semibold leading-none tabular-nums",
                            isToday && "underline decoration-primary decoration-2 underline-offset-2"
                          )}
                        >
                          {cell.dayNumber}
                        </span>

                        {/* Status / holiday dots */}
                        <span
                          className="flex min-h-2 items-center justify-center gap-0.5"
                          aria-hidden="true"
                        >
                          {hasRecords ? (
                            uniqueStatuses.map((status) => (
                              <span
                                key={status}
                                className={cn(
                                  "size-1.5 rounded-full",
                                  formatAttendanceStatus(status).dotClass
                                )}
                              />
                            ))
                          ) : isHoliday ? (
                            <span className="size-1.5 rounded-full bg-primary" />
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
                <LegendDot className="bg-success" label="Present" />
                <LegendDot className="bg-warning" label="Late" />
                <LegendDot className="bg-error" label="Absent" />
                <LegendDot className="bg-info" label="Excused" />
                <LegendDot className="bg-primary" label="Holiday" />
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-sm border border-border bg-surface-subtle"
                    aria-hidden="true"
                  />
                  <span>Unrecorded</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-sm border border-dashed border-border"
                    aria-hidden="true"
                  />
                  <span>Future</span>
                </span>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-2 text-[11px] text-muted-foreground">
                <InfoIcon
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Blank or unrecorded dates never indicate absence. Only
                  finalized attendance sessions marked by your institute appear
                  as Present, Late, Absent, or Excused.
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Right Panel: Selected Day Details */}
          <div className="space-y-4 xl:col-span-5">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      {selectedDate
                        ? (formatInstituteDate(selectedDate, effectiveTimeZone, {
                            includeWeekday: true,
                            includeYear: true,
                          }) ?? selectedDate)
                        : "Day Inspector"}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {selectedDate
                        ? "Finalized daily attendance & holiday info"
                        : "Tap a day on the calendar to inspect its details"}
                    </CardDescription>
                  </div>
                  {selectedDate ? (
                    selectedDateHolidays.length > 0 ? (
                      <DayStateBadge state="holiday" />
                    ) : selectedDateRecords.length === 0 ? (
                      <DayStateBadge
                        state={selectedDateIsFuture ? "future" : "unrecorded"}
                      />
                    ) : null
                  ) : null}
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {!selectedDate ? (
                  <DashboardSectionEmpty
                    icon={CalendarDaysIcon}
                    tone="teal"
                    title="No date selected"
                    description="Choose any calendar date to view check-in/check-out times, branch information, and holiday notes."
                  />
                ) : (
                  <>
                    {selectedDateHolidays.map((holiday) => (
                      <div
                        key={holiday.id}
                        className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary-soft/60 px-3 py-2.5 text-xs"
                      >
                        <CalendarOffIcon
                          className="mt-0.5 size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground">
                            {holiday.name}
                          </p>
                          {holiday.description ? (
                            <p className="mt-0.5 text-muted-foreground">
                              {holiday.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ))}

                    {selectedDateRecords.length > 0 ? (
                      <div className="space-y-2.5">
                        {selectedDateRecords.map((record) => (
                          <DailyRecordCard
                            key={record.id}
                            record={record}
                            timeZone={effectiveTimeZone}
                          />
                        ))}
                      </div>
                    ) : selectedDateIsFuture ? (
                      <DashboardSectionEmpty
                        icon={ClockIcon}
                        tone="secondary"
                        title="Future date"
                        description="Daily attendance has not occurred yet for this date."
                      />
                    ) : selectedDateHolidays.length > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No daily attendance session was recorded on this
                        holiday.
                      </p>
                    ) : (
                      <DashboardSectionEmpty
                        icon={CalendarDaysIcon}
                        tone="secondary"
                        title="No attendance recorded"
                        description="No finalized daily attendance record exists for this date. Missing records are not treated as absences."
                      />
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Daily Attendance History List */}
      {!errorMeta ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  {selectedDate
                    ? "Selected Date Records"
                    : `Daily Attendance History (${formatMonthLabel(activeMonth)})`}
                </CardTitle>
                <CardDescription className="text-xs">
                  Distinct daily session records with check-in, check-out, and
                  branch details
                </CardDescription>
              </div>
              <Link
                href={`/learn/attendance/lectures${selectedCourseId ? `?course=${encodeURIComponent(selectedCourseId)}` : ""}`}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Switch to lecture attendance
              </Link>
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            {dailyQuery.isLoading ? (
              <DashboardSectionSkeleton rows={3} />
            ) : displayedHistory.length === 0 ? (
              <DashboardSectionEmpty
                icon={CalendarDaysIcon}
                tone="teal"
                title={
                  selectedDate
                    ? "No daily records for this date"
                    : "No daily attendance recorded this month"
                }
                description={
                  selectedDate
                    ? selectedDateIsFuture
                      ? "This date is in the future."
                      : "No finalized daily attendance record exists for the selected date."
                    : "Finalized daily attendance records for this month will appear here. Try navigating to another month."
                }
              />
            ) : (
              <div className="space-y-2.5">
                {displayedHistory.map((record) => (
                  <DailyRecordCard
                    key={record.id}
                    record={record}
                    timeZone={effectiveTimeZone}
                    showDate
                  />
                ))}
              </div>
            )}

            {!selectedDate ? (
              <AttendancePaginationBar
                pagination={pagination}
                itemCount={records.length}
                isFetching={dailyQuery.isFetching}
                onPageChange={(nextOffset) => setOffset(nextOffset)}
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function DailyRecordCard({
  record,
  timeZone,
  showDate = false,
}: {
  record: AttendanceRecord
  timeZone: string
  showDate?: boolean
}) {
  const checkInLabel = formatInstituteTime(record.check_in_at, timeZone)
  const checkOutLabel = formatInstituteTime(record.check_out_at, timeZone)
  const dateLabel =
    formatInstituteDate(record.attendance_date, timeZone, {
      includeWeekday: true,
      includeYear: true,
    }) ?? record.attendance_date

  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          {showDate ? (
            <p className="text-sm font-semibold text-foreground tabular-nums">
              {dateLabel}
            </p>
          ) : null}
          <p
            className={cn(
              "truncate text-xs text-muted-foreground",
              !showDate && "text-sm font-semibold text-foreground"
            )}
          >
            {record.course?.name ?? "Enrolled course"} · {record.batch.name}
          </p>
          {record.branch ? (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Building2Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {record.branch.name}
                {record.branch.code ? ` (${record.branch.code})` : ""}
              </span>
            </p>
          ) : null}
        </div>
        <AttendanceStatusBadge status={record.status} />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/70 pt-2.5 text-xs text-muted-foreground tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <LogInIcon
            className="size-3.5 shrink-0 text-success-soft-foreground"
            aria-hidden="true"
          />
          <span>Check-in:</span>
          <strong className="font-medium text-foreground">
            {checkInLabel ?? "Not recorded"}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LogOutIcon
            className="size-3.5 shrink-0 text-info-soft-foreground"
            aria-hidden="true"
          />
          <span>Check-out:</span>
          <strong className="font-medium text-foreground">
            {checkOutLabel ?? "Not recorded"}
          </strong>
        </span>
      </div>

      {record.visits.length > 1 ? (
        <div className="mt-2 space-y-1 border-t border-border/60 pt-2">
          <p className="text-[11px] font-medium text-muted-foreground">
            Visits ({record.visits.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {record.visits.map((visit) => {
              const inTime = formatInstituteTime(visit.checked_in_at, timeZone)
              const outTime = formatInstituteTime(
                visit.checked_out_at,
                timeZone
              )
              return (
                <Badge
                  key={visit.id}
                  variant="outline"
                  className="px-2 py-0.5 text-[10px] font-normal tabular-nums"
                >
                  {inTime ?? "—"} – {outTime ?? "Open"} ·{" "}
                  {formatVisitStatus(visit.status)}
                </Badge>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn("size-2.5 rounded-full", className)}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  )
}
