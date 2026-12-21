"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  Building2Icon,
  CalendarCheck2Icon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CalendarOffIcon,
  ClipboardListIcon,
  ClockIcon,
  FileCheck2Icon,
  FolderOpenIcon,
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
  useStudentCourseDetail,
  useStudentHolidays,
  useStudentLectures,
} from "@/features/learn/hooks/use-learn-data"
import type { LectureItem } from "@/features/learn/types"
import {
  addIsoDays,
  formatBatchAssignmentPhase,
  formatCourseDuration,
  formatDateRange,
  formatEnrollmentStatus,
  formatInstituteDate,
  formatRecordStatus,
  getBatchAssignmentPhase,
  getInstituteTodayIsoDate,
  getUniqueFaculty,
  mapLearnError,
  resolveSafeTimeZone,
} from "@/features/learn/utils"
import { CourseAssignmentsSection } from "@/features/assignments/components/course-assignments-section"
import { CourseExamsSection } from "@/features/exams/components/course-exams-section"
import { CourseMaterialsSection } from "@/features/materials/components/course-materials-section"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function CourseDetailView({ courseId }: { courseId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const [selectedLecture, setSelectedLecture] =
    React.useState<LectureItem | null>(null)

  const isValidCourseId = UUID_PATTERN.test(courseId)
  const canQuery =
    Boolean(activeInstituteId) && !isTransitioning && isValidCourseId
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const todayIso = getInstituteTodayIsoDate(timeZone)
  const upcomingEndIso = addIsoDays(todayIso, 13)

  const detailQuery = useStudentCourseDetail(
    activeInstituteId,
    courseId,
    canQuery
  )
  const lecturesQuery = useStudentLectures(
    activeInstituteId,
    {
      from_date: todayIso,
      to_date: upcomingEndIso,
      course_id: courseId,
    },
    canQuery && detailQuery.isSuccess
  )
  const holidaysQuery = useStudentHolidays(
    activeInstituteId,
    {
      from_date: todayIso,
      to_date: upcomingEndIso,
      course_id: courseId,
    },
    canQuery && detailQuery.isSuccess
  )

  const errorMeta = detailQuery.isError
    ? mapLearnError(detailQuery.error)
    : null

  const detail = detailQuery.data
  const subjectNameById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const subject of detail?.subjects ?? []) {
      map.set(subject.id, subject.name)
    }
    return map
  }, [detail?.subjects])

  const allFaculty = React.useMemo(() => {
    if (!detail) {
      return []
    }
    return getUniqueFaculty(
      detail.enrollments.flatMap((enrollment) =>
        enrollment.batches.flatMap((assignment) => assignment.faculty)
      )
    )
  }, [detail])

  const effectiveTimeZone = lecturesQuery.data?.timezone ?? timeZone
  const lectures = lecturesQuery.data?.lectures ?? []
  const holidays = holidaysQuery.data ?? []

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title={detail?.course.name ?? "Course Details"}
        subtitle="Course overview, enrollment history, subjects, faculty, and schedule"
      />

      <div>
        <Link
          href="/learn"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
          <span>Back to My Courses</span>
        </Link>
      </div>

      {!isValidCourseId ? (
        <DashboardSectionError
          title="Invalid course link"
          message="The requested course identifier is not valid."
          retryable={false}
        />
      ) : detailQuery.isLoading ? (
        <Card>
          <CardHeader>
            <div className="h-5 w-1/2 animate-pulse rounded-md bg-muted" />
            <div className="h-3.5 w-1/3 animate-pulse rounded-md bg-muted" />
          </CardHeader>
          <CardContent>
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      ) : errorMeta || !detail ? (
        <DashboardSectionError
          title={errorMeta?.title ?? "Course unavailable"}
          message={
            errorMeta?.message ?? "This course could not be loaded right now."
          }
          retryable={errorMeta?.retryable ?? true}
          onRetry={() => void detailQuery.refetch()}
          isRetrying={detailQuery.isFetching}
        />
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {/* Course Summary Hero */}
          <Card className="bg-linear-to-br from-primary-soft/60 to-card">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
                    aria-hidden="true"
                  >
                    <BookOpenIcon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-lg sm:text-xl">
                      {detail.course.name}
                    </CardTitle>
                    <CardDescription className="text-xs font-mono">
                      {detail.course.code}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={formatRecordStatus(detail.course.status).variant}
                    className="capitalize"
                  >
                    {formatRecordStatus(detail.course.status).label}
                  </Badge>
                  {formatCourseDuration(
                    detail.course.duration_value,
                    detail.course.duration_unit
                  ) ? (
                    <Badge variant="outline" className="tabular-nums">
                      <ClockIcon className="size-3" aria-hidden="true" />
                      {formatCourseDuration(
                        detail.course.duration_value,
                        detail.course.duration_unit
                      )}
                    </Badge>
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {detail.course.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {detail.course.description}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/learn/schedule?course=${encodeURIComponent(detail.course.id)}`}
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  <CalendarClockIcon className="size-3.5" aria-hidden="true" />
                  <span>Full Lecture Schedule</span>
                </Link>
                <Link
                  href={`/learn/timetable?course=${encodeURIComponent(detail.course.id)}`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
                  <span>Recurring Timetable</span>
                </Link>
                <Link
                  href={`/learn/attendance?course=${encodeURIComponent(detail.course.id)}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                  })}
                >
                  <CalendarCheck2Icon className="size-3.5" aria-hidden="true" />
                  <span>Attendance</span>
                </Link>
                <Link
                  href={`/learn/materials?course=${encodeURIComponent(detail.course.id)}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                  })}
                >
                  <FolderOpenIcon className="size-3.5" aria-hidden="true" />
                  <span>Materials</span>
                </Link>
                <Link
                  href={`/learn/assignments?course=${encodeURIComponent(detail.course.id)}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                  })}
                >
                  <FileCheck2Icon className="size-3.5" aria-hidden="true" />
                  <span>Assignments</span>
                </Link>
                <Link
                  href={`/exams?course=${encodeURIComponent(detail.course.id)}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                  })}
                >
                  <ClipboardListIcon className="size-3.5" aria-hidden="true" />
                  <span>Examinations</span>
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
            {/* Primary column */}
            <div className="space-y-4 lg:col-span-7">
              {/* Enrollment & Assigned Batches */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <LayersIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Enrollment &amp; Assigned Batches</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Includes current and historical batch assignment dates
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {detail.enrollments.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={LayersIcon}
                      title="No enrollment records"
                      description="No active or historical enrollment records were returned for this course."
                    />
                  ) : (
                    detail.enrollments.map((enrollment) => {
                      const statusMeta = formatEnrollmentStatus(
                        enrollment.status
                      )
                      const admissionLabel = formatInstituteDate(
                        enrollment.admission_date,
                        effectiveTimeZone
                      )
                      const startLabel = formatInstituteDate(
                        enrollment.start_date,
                        effectiveTimeZone
                      )
                      const expectedEndLabel = formatInstituteDate(
                        enrollment.expected_end_date,
                        effectiveTimeZone
                      )

                      return (
                        <div
                          key={enrollment.enrollment_id}
                          className="space-y-3 rounded-xl border border-border bg-surface-subtle p-3.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground">
                                {enrollment.enrollment_code ?? "Enrollment"}
                              </p>
                              {enrollment.branch ? (
                                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                  <Building2Icon
                                    className="size-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{enrollment.branch.name}</span>
                                </p>
                              ) : null}
                            </div>
                            <Badge
                              variant={statusMeta.variant}
                              className="capitalize"
                            >
                              {statusMeta.label}
                            </Badge>
                          </div>

                          {admissionLabel || startLabel || expectedEndLabel ? (
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                              {admissionLabel ? (
                                <span>Admitted: {admissionLabel}</span>
                              ) : null}
                              {startLabel ? (
                                <span>Start: {startLabel}</span>
                              ) : null}
                              {expectedEndLabel ? (
                                <span>Est. end: {expectedEndLabel}</span>
                              ) : null}
                            </div>
                          ) : null}

                          {enrollment.batches.length > 0 ? (
                            <div className="space-y-2 border-t border-border pt-2.5">
                              {enrollment.batches.map((assignment) => {
                                const phase = getBatchAssignmentPhase(
                                  assignment.start_date,
                                  assignment.end_date,
                                  todayIso
                                )
                                const phaseMeta =
                                  formatBatchAssignmentPhase(phase)
                                const batch = assignment.batch
                                const periodLabel = assignment.end_date
                                  ? formatDateRange(
                                      assignment.start_date,
                                      assignment.end_date,
                                      effectiveTimeZone
                                    )
                                  : `From ${formatInstituteDate(assignment.start_date, effectiveTimeZone) ?? assignment.start_date}`

                                return (
                                  <div
                                    key={assignment.assignment_id}
                                    className={cn(
                                      "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5",
                                      phase === "historical" && "opacity-80"
                                    )}
                                  >
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <p className="truncate text-sm font-semibold text-foreground">
                                          {batch?.name ?? "Batch"}
                                        </p>
                                        <Badge
                                          variant={phaseMeta.variant}
                                          className="px-2 py-0.5 text-[10px]"
                                        >
                                          {phaseMeta.label}
                                        </Badge>
                                      </div>
                                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {[
                                          batch?.code,
                                          assignment.roll_number
                                            ? `Roll #${assignment.roll_number}`
                                            : null,
                                          periodLabel,
                                        ]
                                          .filter(Boolean)
                                          .join(" • ")}
                                      </p>
                                    </div>

                                    {batch ? (
                                      <Link
                                        href={`/learn/batches/${encodeURIComponent(batch.id)}`}
                                        className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      >
                                        <span>Batch Details</span>
                                        <ArrowRightIcon
                                          className="size-3.5"
                                          aria-hidden="true"
                                        />
                                      </Link>
                                    ) : null}
                                  </div>
                                )
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              No batch assigned for this enrollment yet.
                            </p>
                          )}
                        </div>
                      )
                    })
                  )}
                </CardContent>
              </Card>

              {/* Academic Schedule Preview (next 14 days actual lectures) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarClockIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Upcoming Lectures (Next 14 Days)</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Actual scheduled lectures in {effectiveTimeZone}
                  </CardDescription>
                  <CardAction>
                    <Link
                      href={`/learn/schedule?course=${encodeURIComponent(detail.course.id)}`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>View all</span>
                      <ArrowRightIcon
                        className="size-3.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </CardAction>
                </CardHeader>
                <CardContent className="space-y-3">
                  {holidays.length > 0 ? (
                    <div className="space-y-1.5">
                      {holidays.slice(0, 2).map((holiday) => (
                        <div
                          key={holiday.id}
                          className="flex items-start gap-2 rounded-xl border border-warning/25 bg-warning-soft/40 px-3 py-2 text-xs"
                        >
                          <CalendarOffIcon
                            className="mt-0.5 size-3.5 shrink-0 text-warning-soft-foreground"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground">
                              {holiday.name}{" "}
                              <span className="font-normal text-muted-foreground tabular-nums">
                                ({formatDateRange(
                                  holiday.start_date,
                                  holiday.end_date,
                                  effectiveTimeZone
                                )})
                              </span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {lecturesQuery.isLoading ? (
                    <DashboardSectionSkeleton rows={3} />
                  ) : lecturesQuery.isError ? (
                    <DashboardSectionError
                      title="Could not load course schedule"
                      message={mapLearnError(lecturesQuery.error).message}
                      onRetry={() => void lecturesQuery.refetch()}
                      isRetrying={lecturesQuery.isFetching}
                    />
                  ) : lectures.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={CalendarClockIcon}
                      tone="primary"
                      title="No lectures scheduled"
                      description="No persisted lectures were found for this course over the next 14 days."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {lectures.slice(0, 6).map((lecture) => (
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

              {/* Examinations for this course (reuses shared SP-11 exams module) */}
              <CourseExamsSection
                instituteId={activeInstituteId}
                courseId={detail.course.id}
                timeZone={effectiveTimeZone}
                enabled={canQuery && detailQuery.isSuccess}
              />

              {/* Assignments for this course (reuses shared SP-10 assignments module) */}
              <CourseAssignmentsSection
                instituteId={activeInstituteId}
                courseId={detail.course.id}
                timeZone={effectiveTimeZone}
                enabled={canQuery && detailQuery.isSuccess}
              />

              {/* Academic Materials for this course (reuses shared SP-09 materials module) */}
              <CourseMaterialsSection
                instituteId={activeInstituteId}
                courseId={detail.course.id}
                timeZone={effectiveTimeZone}
                enabled={canQuery && detailQuery.isSuccess}
              />
            </div>

            {/* Secondary column: Subjects & Faculty */}
            <div className="space-y-4 lg:col-span-5">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookOpenIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Subjects ({detail.subjects.length})</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Curriculum subjects associated with this course
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {detail.subjects.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={BookOpenIcon}
                      tone="teal"
                      title="No subjects listed"
                      description="Your institute has not added subject entries for this course yet."
                    />
                  ) : (
                    <ul className="grid grid-cols-1 gap-2">
                      {detail.subjects.map((subject) => (
                        <li key={subject.id}>
                          <Link
                            href={`/learn/materials?course=${encodeURIComponent(detail.course.id)}&subject=${encodeURIComponent(subject.id)}`}
                            className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 transition-colors outline-none hover:border-primary/35 hover:bg-primary-soft/40 focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            <span className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                              {subject.name}
                            </span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              {subject.code ? (
                                <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                                  {subject.code}
                                </span>
                              ) : null}
                              <ArrowRightIcon
                                className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                                aria-hidden="true"
                              />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <UserRoundIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Assigned Faculty ({allFaculty.length})</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Faculty assigned across your batches in this course
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {allFaculty.length === 0 ? (
                    <DashboardSectionEmpty
                      icon={UserRoundIcon}
                      tone="purple"
                      title="No faculty assigned yet"
                      description="Faculty assignments will appear once linked to your batch."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {allFaculty.map((member) => {
                        const subjectLabel = member.subject_id
                          ? subjectNameById.get(member.subject_id)
                          : null
                        return (
                          <li
                            key={`${member.id}-${member.subject_id ?? "all"}`}
                            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5"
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
                            {member.assignment_status ? (
                              <Badge
                                variant={
                                  formatRecordStatus(member.assignment_status)
                                    .variant
                                }
                                className="shrink-0 px-2 py-0.5 text-[10px] capitalize"
                              >
                                {
                                  formatRecordStatus(member.assignment_status)
                                    .label
                                }
                              </Badge>
                            ) : null}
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
      )}

      <LectureDetailPanel
        lecture={selectedLecture}
        timeZone={effectiveTimeZone}
        onClose={() => setSelectedLecture(null)}
      />
    </div>
  )
}
