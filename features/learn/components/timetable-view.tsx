"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Building2Icon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CalendarOffIcon,
  ClockIcon,
  InfoIcon,
  LayersIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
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
import {
  useStudentCourseDetail,
  useStudentCourses,
  useStudentHolidays,
  useStudentTimetables,
} from "@/features/learn/hooks/use-learn-data"
import {
  addIsoDays,
  formatClockTimeRange,
  formatDateRange,
  formatDayOfWeek,
  formatInstituteDate,
  formatRecordStatus,
  getInstituteTodayIsoDate,
  getIsoWeekRange,
  getUniqueCourseOptions,
  isValidIsoDate,
  mapLearnError,
  resolveSafeTimeZone,
  WEEKDAY_DISPLAY_ORDER,
} from "@/features/learn/utils"

type RangePreset = "this_week" | "next_30_days" | "custom"

export function TimetableView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const initialCourse = searchParams.get("course") ?? ""
  const initialBatch = searchParams.get("batch") ?? ""
  const baseTimeZone = resolveSafeTimeZone(institute?.timezone)
  const todayIso = React.useMemo(
    () => getInstituteTodayIsoDate(baseTimeZone),
    [baseTimeZone]
  )
  const currentWeek = React.useMemo(() => getIsoWeekRange(todayIso), [todayIso])

  const [preset, setPreset] = React.useState<RangePreset>("this_week")
  const [customFrom, setCustomFrom] = React.useState(currentWeek.from_date)
  const [customTo, setCustomTo] = React.useState(addIsoDays(todayIso, 30))
  const [selectedCourseId, setSelectedCourseId] =
    React.useState<string>(initialCourse)
  const [selectedBatchId, setSelectedBatchId] =
    React.useState<string>(initialBatch)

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

  const batchNameById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const enrollment of enrollments) {
      for (const assignment of enrollment.batches) {
        if (assignment.batch) {
          map.set(assignment.batch.id, assignment.batch.name)
        }
      }
    }
    return map
  }, [enrollments])

  const branchNameById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const enrollment of enrollments) {
      if (enrollment.branch) {
        map.set(enrollment.branch.id, enrollment.branch.name)
      }
    }
    return map
  }, [enrollments])

  // Optional subject lookup when a specific course is selected (or single course enrolled)
  const subjectLookupCourseId =
    selectedCourseId || (courseOptions.length === 1 ? courseOptions[0]!.id : "")
  const courseDetailQuery = useStudentCourseDetail(
    activeInstituteId,
    subjectLookupCourseId || null,
    canQuery && Boolean(subjectLookupCourseId)
  )

  const subjectNameById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const subject of courseDetailQuery.data?.subjects ?? []) {
      map.set(subject.id, subject.name)
    }
    return map
  }, [courseDetailQuery.data?.subjects])

  const effectiveRange = React.useMemo(() => {
    if (preset === "this_week") {
      return { from_date: currentWeek.from_date, to_date: currentWeek.to_date }
    }
    if (preset === "next_30_days") {
      return { from_date: todayIso, to_date: addIsoDays(todayIso, 30) }
    }
    return { from_date: customFrom, to_date: customTo }
  }, [preset, currentWeek, todayIso, customFrom, customTo])

  const rangeInvalid =
    Boolean(effectiveRange.from_date) &&
    Boolean(effectiveRange.to_date) &&
    effectiveRange.from_date > effectiveRange.to_date

  const timetableQuery = useStudentTimetables(
    activeInstituteId,
    {
      from_date: effectiveRange.from_date,
      to_date: effectiveRange.to_date,
      course_id: selectedCourseId || undefined,
      batch_id: selectedBatchId || undefined,
    },
    canQuery && !rangeInvalid
  )

  const holidaysQuery = useStudentHolidays(
    activeInstituteId,
    {
      from_date: effectiveRange.from_date,
      to_date: effectiveRange.to_date,
      course_id: selectedCourseId || undefined,
    },
    canQuery && !rangeInvalid
  )

  const effectiveTimeZone = timetableQuery.data?.timezone ?? baseTimeZone
  const entries = React.useMemo(
    () => timetableQuery.data?.timetables ?? [],
    [timetableQuery.data?.timetables]
  )
  const holidays = React.useMemo(
    () => holidaysQuery.data ?? [],
    [holidaysQuery.data]
  )

  const groupedByDay = React.useMemo(() => {
    const map = new Map<number, typeof entries>()
    for (const entry of entries) {
      const list = map.get(entry.day_of_week)
      if (list) {
        list.push(entry)
      } else {
        map.set(entry.day_of_week, [entry])
      }
    }
    return WEEKDAY_DISPLAY_ORDER.filter((day) => map.has(day)).map((day) => ({
      day,
      entries: [...(map.get(day) ?? [])].sort((a, b) =>
        a.start_time.localeCompare(b.start_time)
      ),
    }))
  }, [entries])

  const timetableError = timetableQuery.isError
    ? mapLearnError(timetableQuery.error)
    : null
  const holidaysError = holidaysQuery.isError
    ? mapLearnError(holidaysQuery.error)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="Timetable & Holidays"
        subtitle={`Recurring weekly class patterns and holidays (${effectiveTimeZone})`}
      />

      {/* Explicit recurring vs generated lecture distinction notice */}
      <div className="flex flex-col gap-3 rounded-2xl border border-info/25 bg-info-soft/45 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <InfoIcon
            className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Recurring timetable pattern
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              These entries show your weekly recurring schedule, not confirmed
              lecture occurrences. Check Lecture Schedule for cancellations,
              rescheduled classes, and exact room assignments.
            </p>
          </div>
        </div>
        <Link
          href={`/learn/schedule${selectedCourseId ? `?course=${encodeURIComponent(selectedCourseId)}` : ""}`}
          className={buttonVariants({
            variant: "secondary",
            size: "sm",
            className: "shrink-0 self-start sm:self-center",
          })}
        >
          <CalendarClockIcon className="size-3.5" aria-hidden="true" />
          <span>Lecture Schedule</span>
        </Link>
      </div>

      {/* Filters Card */}
      <Card>
        <CardContent className="space-y-3.5 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "this_week", label: "This Week" },
                { id: "next_30_days", label: "Next 30 Days" },
                { id: "custom", label: "Custom Range" },
              ] as const
            ).map((item) => {
              const active = preset === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={
                    active
                      ? "min-h-9 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                      : "min-h-9 rounded-xl border border-border bg-surface-subtle px-3 text-xs font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40"
                  }
                >
                  {item.label}
                </button>
              )
            })}
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">
              {formatDateRange(
                effectiveRange.from_date,
                effectiveRange.to_date,
                effectiveTimeZone
              )}
            </span>
          </div>

          {preset === "custom" ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="timetable-from-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  From date
                </label>
                <input
                  id="timetable-from-date"
                  type="date"
                  value={customFrom}
                  onChange={(event) => {
                    if (isValidIsoDate(event.target.value)) {
                      setCustomFrom(event.target.value)
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground tabular-nums outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="timetable-to-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  To date
                </label>
                <input
                  id="timetable-to-date"
                  type="date"
                  value={customTo}
                  onChange={(event) => {
                    if (isValidIsoDate(event.target.value)) {
                      setCustomTo(event.target.value)
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground tabular-nums outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>
            </div>
          ) : null}

          {rangeInvalid ? (
            <p
              role="alert"
              className="rounded-xl border border-error/25 bg-error-soft/50 px-3 py-2 text-xs font-medium text-error-soft-foreground"
            >
              Start date must be on or before end date.
            </p>
          ) : null}

          {courseOptions.length > 1 ||
          batchOptions.length > 1 ||
          selectedCourseId ||
          selectedBatchId ? (
            <div className="grid grid-cols-1 gap-2.5 border-t border-border pt-3 sm:grid-cols-2">
              {courseOptions.length > 1 || selectedCourseId ? (
                <div className="space-y-1">
                  <label
                    htmlFor="timetable-course-filter"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Course
                  </label>
                  <select
                    id="timetable-course-filter"
                    value={selectedCourseId}
                    onChange={(event) => {
                      setSelectedCourseId(event.target.value)
                      setSelectedBatchId("")
                    }}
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
                    htmlFor="timetable-batch-filter"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Batch
                  </label>
                  <select
                    id="timetable-batch-filter"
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
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        {/* Recurring Weekly Timetable */}
        <div className="space-y-4 lg:col-span-8">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarDaysIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Weekly Timetable</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Recurring slots effective during the selected window
                  </CardDescription>
                </div>
                {entries.length > 0 ? (
                  <Badge variant="outline" className="tabular-nums">
                    {entries.length} {entries.length === 1 ? "slot" : "slots"}
                  </Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              {rangeInvalid ? (
                <DashboardSectionEmpty
                  icon={CalendarDaysIcon}
                  title="Adjust date range"
                  description="Choose a valid date range to display recurring timetable entries."
                />
              ) : timetableQuery.isLoading ? (
                <DashboardSectionSkeleton rows={4} />
              ) : timetableError ? (
                <DashboardSectionError
                  title={timetableError.title}
                  message={timetableError.message}
                  retryable={timetableError.retryable}
                  onRetry={() => void timetableQuery.refetch()}
                  isRetrying={timetableQuery.isFetching}
                />
              ) : groupedByDay.length === 0 ? (
                <DashboardSectionEmpty
                  icon={CalendarDaysIcon}
                  tone="info"
                  title="No recurring timetable entries"
                  description="No active recurring timetable slots apply to your enrollments during this date range."
                />
              ) : (
                <div className="space-y-4">
                  {groupedByDay.map((group) => (
                    <section key={group.day} className="space-y-2">
                      <div className="flex items-center justify-between border-b border-border pb-1.5">
                        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {formatDayOfWeek(group.day)}
                        </h2>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {group.entries.length}{" "}
                          {group.entries.length === 1 ? "slot" : "slots"}
                        </span>
                      </div>

                      <ul className="space-y-2">
                        {group.entries.map((entry) => {
                          const subjectLabel = entry.subject_id
                            ? subjectNameById.get(entry.subject_id)
                            : null
                          const batchLabel = batchNameById.get(entry.batch_id)
                          const statusMeta = formatRecordStatus(entry.status)
                          const effectiveRangeLabel = entry.effective_until
                            ? formatDateRange(
                                entry.effective_from,
                                entry.effective_until,
                                effectiveTimeZone
                              )
                            : `From ${formatInstituteDate(entry.effective_from, effectiveTimeZone) ?? entry.effective_from}`

                          return (
                            <li
                              key={entry.id}
                              className="flex flex-col gap-1.5 rounded-xl border border-dashed border-border bg-surface-subtle p-3.5"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-foreground">
                                    {subjectLabel ?? "Recurring Class"}
                                  </p>
                                  <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-primary tabular-nums">
                                    <ClockIcon
                                      className="size-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {formatClockTimeRange(
                                        entry.start_time,
                                        entry.end_time
                                      )}
                                    </span>
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="px-2 py-0.5 text-[10px]"
                                  >
                                    Recurring
                                  </Badge>
                                  {entry.status &&
                                  entry.status.toLowerCase() !== "active" ? (
                                    <Badge
                                      variant={statusMeta.variant}
                                      className="px-2 py-0.5 text-[10px] capitalize"
                                    >
                                      {statusMeta.label}
                                    </Badge>
                                  ) : null}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                {entry.faculty?.name ? (
                                  <span className="inline-flex min-w-0 items-center gap-1">
                                    <UserRoundIcon
                                      className="size-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">
                                      {entry.faculty.name}
                                    </span>
                                  </span>
                                ) : null}
                                {batchLabel ? (
                                  <Link
                                    href={`/learn/batches/${encodeURIComponent(entry.batch_id)}`}
                                    className="inline-flex min-w-0 items-center gap-1 text-primary hover:underline"
                                  >
                                    <LayersIcon
                                      className="size-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">
                                      {batchLabel}
                                    </span>
                                  </Link>
                                ) : null}
                                <span className="tabular-nums">
                                  Effective: {effectiveRangeLabel}
                                </span>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Institute & Branch Holidays */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarOffIcon
                  className="size-4 text-warning"
                  aria-hidden="true"
                />
                <span>Holidays ({holidays.length})</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Institute-wide and enrolled branch holidays
              </CardDescription>
            </CardHeader>
            <CardContent>
              {rangeInvalid ? (
                <p className="text-xs text-muted-foreground">
                  Choose a valid date range to view holidays.
                </p>
              ) : holidaysQuery.isLoading ? (
                <DashboardSectionSkeleton rows={3} />
              ) : holidaysError ? (
                <DashboardSectionError
                  title={holidaysError.title}
                  message={holidaysError.message}
                  retryable={holidaysError.retryable}
                  onRetry={() => void holidaysQuery.refetch()}
                  isRetrying={holidaysQuery.isFetching}
                />
              ) : holidays.length === 0 ? (
                <DashboardSectionEmpty
                  icon={CalendarOffIcon}
                  tone="secondary"
                  title="No holidays in this window"
                  description="No institute or branch holidays overlap the selected date range."
                />
              ) : (
                <ul className="space-y-2.5">
                  {holidays.map((holiday) => {
                    const branchLabel = holiday.branch_id
                      ? (branchNameById.get(holiday.branch_id) ?? "Branch")
                      : "Institute-wide"

                    return (
                      <li
                        key={holiday.id}
                        className="space-y-1.5 rounded-xl border border-warning/25 bg-warning-soft/35 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            {holiday.name}
                          </p>
                          <Badge
                            variant="warning"
                            className="shrink-0 px-2 py-0.5 text-[10px]"
                          >
                            Holiday
                          </Badge>
                        </div>
                        <p className="text-xs font-medium text-muted-foreground tabular-nums">
                          {formatDateRange(
                            holiday.start_date,
                            holiday.end_date,
                            effectiveTimeZone
                          )}
                        </p>
                        {holiday.description ? (
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {holiday.description}
                          </p>
                        ) : null}
                        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Building2Icon
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{branchLabel}</span>
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
