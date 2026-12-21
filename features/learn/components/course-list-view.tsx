"use client"

import Link from "next/link"
import {
  ArrowRightIcon,
  BookOpenIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarDaysIcon,
  ClockIcon,
  LayersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { useStudentCourses } from "@/features/learn/hooks/use-learn-data"
import type { StudentEnrollment } from "@/features/learn/types"
import {
  formatBatchAssignmentPhase,
  formatCourseDuration,
  formatEnrollmentStatus,
  formatInstituteDate,
  getBatchAssignmentPhase,
  getInstituteTodayIsoDate,
  mapLearnError,
  resolveSafeTimeZone,
} from "@/features/learn/utils"
import { cn } from "@/lib/utils"

export function CourseListView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const coursesQuery = useStudentCourses(activeInstituteId, canQuery)
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const todayIso = getInstituteTodayIsoDate(timeZone)

  const enrollments = coursesQuery.data ?? []
  const errorMeta = coursesQuery.isError
    ? mapLearnError(coursesQuery.error)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      <LearnSectionTabs
        title="My Courses"
        subtitle={
          institute
            ? `Your enrolled courses and assigned batches at ${institute.name}`
            : "Your enrolled courses and assigned batches"
        }
      />

      {coursesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1].map((index) => (
            <Card key={index}>
              <CardHeader>
                <div className="h-5 w-2/3 animate-pulse rounded-md bg-muted" />
                <div className="h-3.5 w-1/3 animate-pulse rounded-md bg-muted" />
              </CardHeader>
              <CardContent>
                <DashboardSectionSkeleton rows={2} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void coursesQuery.refetch()}
          isRetrying={coursesQuery.isFetching}
        />
      ) : enrollments.length === 0 ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={BookOpenIcon}
              tone="info"
              title="No course enrollments found"
              description="You do not currently have any course enrollments linked to your profile at this institute."
              action={
                <Link
                  href="/learn/schedule"
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  View Schedule
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {enrollments.length}{" "}
              {enrollments.length === 1 ? "enrollment" : "enrollments"}
            </span>
            <div className="flex items-center gap-2">
              <Link
                href="/learn/schedule"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CalendarClockIcon className="size-3.5" aria-hidden="true" />
                <span>Lecture Schedule</span>
              </Link>
              <Link
                href="/learn/timetable"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
                <span>Timetable</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {enrollments.map((enrollment) => (
              <EnrollmentCourseCard
                key={enrollment.enrollment_id}
                enrollment={enrollment}
                timeZone={timeZone}
                todayIso={todayIso}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function EnrollmentCourseCard({
  enrollment,
  timeZone,
  todayIso,
}: {
  enrollment: StudentEnrollment
  timeZone: string
  todayIso: string
}) {
  const course = enrollment.course ?? null
  const statusMeta = formatEnrollmentStatus(enrollment.status)
  const durationLabel = formatCourseDuration(
    course?.duration_value,
    course?.duration_unit
  )
  const startDateLabel = formatInstituteDate(enrollment.start_date, timeZone)
  const endDateLabel = formatInstituteDate(
    enrollment.expected_end_date,
    timeZone
  )
  const admissionDateLabel = formatInstituteDate(
    enrollment.admission_date,
    timeZone
  )

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground"
              aria-hidden="true"
            >
              <BookOpenIcon className="size-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate text-base">
                {course?.name ?? "Enrolled Course"}
              </CardTitle>
              <CardDescription className="truncate text-xs">
                {[course?.code, enrollment.enrollment_code]
                  .filter(Boolean)
                  .join(" • ") || "Enrollment record"}
              </CardDescription>
            </div>
          </div>
          <Badge variant={statusMeta.variant} className="shrink-0 capitalize">
            {statusMeta.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3.5">
        {course?.description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {course.description}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface-subtle px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Building2Icon className="size-3 shrink-0" aria-hidden="true" />
              <span>Branch</span>
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-foreground">
              {enrollment.branch?.name ?? "Not specified"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface-subtle px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <ClockIcon className="size-3 shrink-0" aria-hidden="true" />
              <span>Duration</span>
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-foreground tabular-nums">
              {durationLabel ?? "Not specified"}
            </p>
          </div>
        </div>

        {startDateLabel || endDateLabel || admissionDateLabel ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
            {admissionDateLabel ? (
              <span>Admitted: {admissionDateLabel}</span>
            ) : null}
            {startDateLabel ? <span>Starts: {startDateLabel}</span> : null}
            {endDateLabel ? <span>Est. end: {endDateLabel}</span> : null}
          </div>
        ) : null}

        {/* Assigned Batches */}
        <div className="space-y-2 border-t border-border pt-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <LayersIcon className="size-3" aria-hidden="true" />
            <span>Assigned Batches ({enrollment.batches.length})</span>
          </p>

          {enrollment.batches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-2 text-xs text-muted-foreground">
              No batch currently assigned for this enrollment.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {enrollment.batches.map((assignment) => {
                const phase = getBatchAssignmentPhase(
                  assignment.start_date,
                  assignment.end_date,
                  todayIso
                )
                const phaseMeta = formatBatchAssignmentPhase(phase)
                const batch = assignment.batch
                if (!batch) {
                  return (
                    <Badge
                      key={assignment.assignment_id}
                      variant="secondary"
                      className="px-2.5 py-1 text-xs"
                    >
                      Batch unavailable
                    </Badge>
                  )
                }

                return (
                  <Link
                    key={assignment.assignment_id}
                    href={`/learn/batches/${encodeURIComponent(batch.id)}`}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors outline-none hover:border-primary/35 hover:bg-primary-soft/50 focus-visible:ring-2 focus-visible:ring-ring/40",
                      phase === "historical" && "opacity-75"
                    )}
                  >
                    <span className="truncate font-semibold">{batch.name}</span>
                    {assignment.roll_number ? (
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        #{assignment.roll_number}
                      </span>
                    ) : null}
                    <Badge
                      variant={phaseMeta.variant}
                      className="px-1.5 py-0.5 text-[10px]"
                    >
                      {phaseMeta.label}
                    </Badge>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </CardContent>

      {course ? (
        <CardFooter className="justify-between gap-2 bg-surface-subtle/60 px-4 py-3">
          <Link
            href={`/learn/schedule?course=${encodeURIComponent(course.id)}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CalendarClockIcon className="size-3.5" aria-hidden="true" />
            <span>Schedule</span>
          </Link>
          <Link
            href={`/learn/courses/${encodeURIComponent(course.id)}`}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <span>Course Details</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </CardFooter>
      ) : null}
    </Card>
  )
}
