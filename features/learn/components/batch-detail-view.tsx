"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarDaysIcon,
  ClockIcon,
  LayersIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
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
  useStudentBatchDetail,
  useStudentCourseDetail,
  useStudentLectures,
  useStudentTimetables,
} from "@/features/learn/hooks/use-learn-data"
import type { LectureItem } from "@/features/learn/types"
import {
  formatBatchAssignmentPhase,
  formatClockTimeRange,
  formatDateRange,
  formatDayOfWeek,
  formatInstituteDate,
  formatRecordStatus,
  getBatchAssignmentPhase,
  getInstituteTodayIsoDate,
  getIsoWeekRange,
  mapLearnError,
  resolveSafeTimeZone,
  WEEKDAY_DISPLAY_ORDER,
} from "@/features/learn/utils"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function BatchDetailView({ batchId }: { batchId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const [selectedLecture, setSelectedLecture] =
    React.useState<LectureItem | null>(null)

  const isValidBatchId = UUID_PATTERN.test(batchId)
  const canQuery =
    Boolean(activeInstituteId) && !isTransitioning && isValidBatchId
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const todayIso = getInstituteTodayIsoDate(timeZone)
  const currentWeek = React.useMemo(() => getIsoWeekRange(todayIso), [todayIso])

  const batchQuery = useStudentBatchDetail(activeInstituteId, batchId, canQuery)
  const batchDetail = batchQuery.data
  const courseId = batchDetail?.course?.id ?? null

  const courseDetailQuery = useStudentCourseDetail(
    activeInstituteId,
    courseId,
    canQuery && Boolean(courseId)
  )
  const timetableQuery = useStudentTimetables(
    activeInstituteId,
    {
      from_date: currentWeek.from_date,
      to_date: currentWeek.to_date,
      batch_id: batchId,
    },
    canQuery && batchQuery.isSuccess
  )
  const lecturesQuery = useStudentLectures(
    activeInstituteId,
    {
      from_date: currentWeek.from_date,
      to_date: currentWeek.to_date,
      batch_id: batchId,
    },
    canQuery && batchQuery.isSuccess
  )

  const subjectNameById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const subject of courseDetailQuery.data?.subjects ?? []) {
      map.set(subject.id, subject.name)
    }
    return map
  }, [courseDetailQuery.data?.subjects])

  const effectiveTimeZone =
    lecturesQuery.data?.timezone ?? timetableQuery.data?.timezone ?? timeZone

  const groupedTimetables = React.useMemo(() => {
    const entries = timetableQuery.data?.timetables ?? []
    const byDay = new Map<number, typeof entries>()
    for (const entry of entries) {
      const list = byDay.get(entry.day_of_week)
      if (list) {
        list.push(entry)
      } else {
        byDay.set(entry.day_of_week, [entry])
      }
    }
    return WEEKDAY_DISPLAY_ORDER.filter((day) => byDay.has(day)).map((day) => ({
      day,
      entries: [...(byDay.get(day) ?? [])].sort((a, b) =>
        a.start_time.localeCompare(b.start_time)
      ),
    }))
  }, [timetableQuery.data?.timetables])

  const errorMeta = batchQuery.isError ? mapLearnError(batchQuery.error) : null

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title={batchDetail?.batch.name ?? "Batch Details"}
        subtitle="Your batch information, assignment dates, faculty, and schedule"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/learn"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
          <span>Back to My Courses</span>
        </Link>
        {batchDetail?.course ? (
          <Link
            href={`/learn/courses/${encodeURIComponent(batchDetail.course.id)}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BookOpenIcon className="size-3.5" aria-hidden="true" />
            <span>{batchDetail.course.name}</span>
          </Link>
        ) : null}
      </div>

      {!isValidBatchId ? (
        <DashboardSectionError
          title="Invalid batch link"
          message="The requested batch identifier is not valid."
          retryable={false}
        />
      ) : batchQuery.isLoading ? (
        <Card>
          <CardHeader>
            <div className="h-5 w-1/2 animate-pulse rounded-md bg-muted" />
            <div className="h-3.5 w-1/3 animate-pulse rounded-md bg-muted" />
          </CardHeader>
          <CardContent>
            <DashboardSectionSkeleton rows={3} />
          </CardContent>
        </Card>
      ) : errorMeta || !batchDetail ? (
        <DashboardSectionError
          title={errorMeta?.title ?? "Batch unavailable"}
          message={
            errorMeta?.message ?? "This batch could not be loaded right now."
          }
          retryable={errorMeta?.retryable ?? true}
          onRetry={() => void batchQuery.refetch()}
          isRetrying={batchQuery.isFetching}
        />
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {/* Batch Summary Card */}
          <Card className="bg-linear-to-br from-teal-soft/50 to-card">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-teal-soft text-teal-soft-foreground"
                    aria-hidden="true"
                  >
                    <LayersIcon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-lg sm:text-xl">
                      {batchDetail.batch.name}
                    </CardTitle>
                    <CardDescription className="text-xs font-mono">
                      {batchDetail.batch.code}
                    </CardDescription>
                  </div>
                </div>
                {batchDetail.batch.status ? (
                  <Badge
                    variant={
                      formatRecordStatus(batchDetail.batch.status).variant
                    }
                    className="capitalize"
                  >
                    {formatRecordStatus(batchDetail.batch.status).label}
                  </Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-card/80 px-3.5 py-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <BookOpenIcon className="size-3.5" aria-hidden="true" />
                    <span>Course</span>
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                    {batchDetail.course?.name ?? "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card/80 px-3.5 py-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <Building2Icon className="size-3.5" aria-hidden="true" />
                    <span>Branch</span>
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                    {batchDetail.branch?.name ?? "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card/80 px-3.5 py-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <ClockIcon className="size-3.5" aria-hidden="true" />
                    <span>Batch Dates</span>
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums">
                    {batchDetail.batch.start_date && batchDetail.batch.end_date
                      ? formatDateRange(
                          batchDetail.batch.start_date,
                          batchDetail.batch.end_date,
                          effectiveTimeZone
                        )
                      : batchDetail.batch.start_date
                        ? `From ${formatInstituteDate(batchDetail.batch.start_date, effectiveTimeZone) ?? batchDetail.batch.start_date}`
                        : "Not specified"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/learn/schedule?batch=${encodeURIComponent(batchDetail.batch.id)}${batchDetail.course ? `&course=${encodeURIComponent(batchDetail.course.id)}` : ""}`}
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  <CalendarClockIcon className="size-3.5" aria-hidden="true" />
                  <span>Batch Lectures</span>
                </Link>
                <Link
                  href={`/learn/timetable?batch=${encodeURIComponent(batchDetail.batch.id)}${batchDetail.course ? `&course=${encodeURIComponent(batchDetail.course.id)}` : ""}`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
                  <span>Full Timetable</span>
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
            <div className="space-y-4 lg:col-span-7">
              {/* Student's Own Assignment Dates */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Your Assignment History
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Effective dates and roll number for your enrollment only
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {batchDetail.assignments.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={LayersIcon}
                      title="No assignment records"
                      description="No effective assignment records were returned for this batch."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {batchDetail.assignments.map((assignment) => {
                        const phase = getBatchAssignmentPhase(
                          assignment.start_date,
                          assignment.end_date,
                          todayIso
                        )
                        const phaseMeta = formatBatchAssignmentPhase(phase)
                        const periodLabel = assignment.end_date
                          ? formatDateRange(
                              assignment.start_date,
                              assignment.end_date,
                              effectiveTimeZone
                            )
                          : `From ${formatInstituteDate(assignment.start_date, effectiveTimeZone) ?? assignment.start_date}`

                        return (
                          <li
                            key={assignment.assignment_id}
                            className={cn(
                              "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5",
                              phase === "historical" && "opacity-80"
                            )}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground tabular-nums">
                                {periodLabel}
                              </p>
                              <p className="text-xs text-muted-foreground tabular-nums">
                                {assignment.roll_number
                                  ? `Roll number: ${assignment.roll_number}`
                                  : "No roll number assigned"}
                              </p>
                            </div>
                            <Badge variant={phaseMeta.variant}>
                              {phaseMeta.label}
                            </Badge>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* This week's actual lectures */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarClockIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>This Week&apos;s Lectures</span>
                  </CardTitle>
                  <CardDescription className="text-xs tabular-nums">
                    Actual scheduled lectures (
                    {formatDateRange(
                      currentWeek.from_date,
                      currentWeek.to_date,
                      effectiveTimeZone
                    )}
                    )
                  </CardDescription>
                  <CardAction>
                    <Link
                      href={`/learn/schedule?batch=${encodeURIComponent(batchDetail.batch.id)}`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft"
                    >
                      <span>Schedule</span>
                      <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                    </Link>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  {lecturesQuery.isLoading ? (
                    <DashboardSectionSkeleton rows={3} />
                  ) : lecturesQuery.isError ? (
                    <DashboardSectionError
                      title="Could not load lectures"
                      message={mapLearnError(lecturesQuery.error).message}
                      onRetry={() => void lecturesQuery.refetch()}
                      isRetrying={lecturesQuery.isFetching}
                    />
                  ) : (lecturesQuery.data?.lectures ?? []).length === 0 ? (
                    <DashboardSectionEmpty
                      icon={CalendarClockIcon}
                      tone="primary"
                      title="No lectures this week"
                      description="No lecture occurrences were recorded for this batch during the current week."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {(lecturesQuery.data?.lectures ?? []).map((lecture) => (
                        <LectureRow
                          key={lecture.id}
                          lecture={lecture}
                          timeZone={effectiveTimeZone}
                          showDate
                          onSelect={setSelectedLecture}
                        />
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4 lg:col-span-5">
              {/* Assigned Faculty */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <UserRoundIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Assigned Faculty ({batchDetail.faculty.length})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {batchDetail.faculty.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={UserRoundIcon}
                      tone="purple"
                      title="No faculty assigned"
                      description="Faculty assignments will appear once configured for this batch."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {batchDetail.faculty.map((member) => {
                        const subjectLabel = member.subject_id
                          ? subjectNameById.get(member.subject_id)
                          : null
                        return (
                          <li
                            key={`${member.id}-${member.subject_id ?? "general"}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div
                                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-purple-soft text-xs font-semibold text-purple-soft-foreground"
                                aria-hidden="true"
                              >
                                {member.name.trim().charAt(0).toUpperCase() ||
                                  "F"}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {member.name}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {[subjectLabel, member.professor_code]
                                    .filter(Boolean)
                                    .join(" • ") || "Faculty member"}
                                </p>
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* Recurring Batch Schedule */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarDaysIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Recurring Batch Schedule</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Weekly pattern only — check Lectures for actual occurrences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {timetableQuery.isLoading ? (
                    <DashboardSectionSkeleton rows={2} />
                  ) : timetableQuery.isError ? (
                    <DashboardSectionError
                      title="Could not load timetable"
                      message={mapLearnError(timetableQuery.error).message}
                      onRetry={() => void timetableQuery.refetch()}
                      isRetrying={timetableQuery.isFetching}
                    />
                  ) : groupedTimetables.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={CalendarDaysIcon}
                      tone="info"
                      title="No recurring slots"
                      description="No active recurring timetable entries apply to this batch this week."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {groupedTimetables.map((group) => (
                        <div key={group.day} className="space-y-1.5">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {formatDayOfWeek(group.day)}
                          </p>
                          <ul className="space-y-1.5">
                            {group.entries.map((entry) => {
                              const subjectLabel = entry.subject_id
                                ? subjectNameById.get(entry.subject_id)
                                : null
                              return (
                                <li
                                  key={entry.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-foreground">
                                      {subjectLabel ?? "Scheduled Class"}
                                    </p>
                                    {entry.faculty?.name ? (
                                      <p className="truncate text-muted-foreground">
                                        {entry.faculty.name}
                                      </p>
                                    ) : null}
                                  </div>
                                  <span className="shrink-0 font-medium text-muted-foreground tabular-nums">
                                    {formatClockTimeRange(
                                      entry.start_time,
                                      entry.end_time
                                    )}
                                  </span>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      <LectureDetailPanel
        lecture={selectedLecture}
        timeZone={effectiveTimeZone}
        onClose={() => setSelectedLecture(null)}
      />
    </div>
  )
}
