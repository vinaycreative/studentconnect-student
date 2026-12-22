"use client"

import Link from "next/link"
import {
  ArrowRightIcon,
  AwardIcon,
  CalendarIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ClockIcon,
  FileTextIcon,
  LayersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
import type {
  DashboardPendingAssignment,
  DashboardPracticeTestsResult,
  DashboardRecentResult,
  DashboardUpcomingExam,
} from "@/features/dashboard/types"
import {
  formatAssignmentStatus,
  formatDateRange,
  formatExamStatus,
  formatExamType,
  formatInstituteDate,
  formatInstituteDateTime,
  formatPercentage,
  formatPracticeStatus,
  formatResultStatus,
  mapDashboardSectionError,
} from "@/features/dashboard/utils"

type UpcomingActivitiesCardProps = {
  timeZone: string
  dashboardLoading: boolean
  dashboardError?: boolean
  pendingAssignments: DashboardPendingAssignment[]
  upcomingExams: DashboardUpcomingExam[]
  recentResults: DashboardRecentResult[]
  practiceTests: {
    data?: DashboardPracticeTestsResult
    isLoading: boolean
    isError: boolean
    error: unknown
    isFetching: boolean
    refetch: () => void
  }
}

export function UpcomingActivitiesCard({
  timeZone,
  dashboardLoading,
  dashboardError = false,
  pendingAssignments,
  upcomingExams,
  recentResults,
  practiceTests,
}: UpcomingActivitiesCardProps) {
  const mappedPracticeError = practiceTests.isError
    ? mapDashboardSectionError(practiceTests.error)
    : null
  const practiceItems = practiceTests.data?.items ?? []
  const practiceTotal = practiceTests.data?.total ?? 0

  return (
    <Card role="region" aria-labelledby="upcoming-activities-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-soft text-purple-soft-foreground"
            aria-hidden="true"
          >
            <ClipboardListIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="upcoming-activities-title">
              Upcoming Activities &amp; Results
            </CardTitle>
            <CardDescription className="text-xs">
              Assignments, official examinations, results, and practice tests
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <Link
            href="/exams"
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>View all</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-5">
        {!dashboardError ? (
          <>
            {/* Official Assignments & Deadlines */}
            <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Pending Assignments
              </p>
              <Badge variant="secondary" className="px-2 py-0.5 text-[10px]">
                Official
              </Badge>
            </div>
            {!dashboardLoading && pendingAssignments.length > 0 ? (
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {pendingAssignments.length} pending
                </span>
                <Link
                  href="/learn/assignments"
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  View all
                </Link>
              </div>
            ) : (
              <Link
                href="/learn/assignments"
                className="text-[11px] font-semibold text-primary hover:underline"
              >
                Assignments
              </Link>
            )}
          </div>

          {dashboardLoading ? (
            <DashboardSectionSkeleton rows={2} />
          ) : pendingAssignments.length === 0 ? (
            <DashboardSectionEmpty
              icon={FileTextIcon}
              tone="teal"
              title="No pending assignments"
              description="Assignments awaiting submission or returned for resubmission will appear here."
            />
          ) : (
            <ul className="space-y-2">
              {pendingAssignments.map((assignment) => {
                const statusMeta = formatAssignmentStatus(assignment.status)
                const dueLabel = formatInstituteDateTime(
                  assignment.due_at,
                  timeZone
                )

                return (
                  <li key={assignment.id}>
                    <Link
                      href={`/learn/assignments/${encodeURIComponent(assignment.id)}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/30 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {assignment.title}
                          </p>
                          <Badge
                            variant={statusMeta.variant}
                            className="px-2 py-0.5 text-[10px]"
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                          <ClockIcon className="size-3 shrink-0" aria-hidden="true" />
                          {dueLabel ? `Due ${dueLabel}` : "No due date"}
                        </p>
                      </div>
                      <ArrowRightIcon
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Official Upcoming Examinations */}
        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Upcoming Examinations
              </p>
              <Badge variant="secondary" className="px-2 py-0.5 text-[10px]">
                Official
              </Badge>
            </div>
            {!dashboardLoading && upcomingExams.length > 0 ? (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {upcomingExams.length} scheduled
              </span>
            ) : null}
          </div>

          {dashboardLoading ? (
            <DashboardSectionSkeleton rows={2} />
          ) : upcomingExams.length === 0 ? (
            <DashboardSectionEmpty
              icon={CalendarIcon}
              tone="info"
              title="No upcoming examinations"
              description="Scheduled offline and online competitive examinations will appear here."
            />
          ) : (
            <ul className="space-y-2">
              {upcomingExams.map((exam) => {
                const statusMeta = formatExamStatus(exam.status)
                const dateLabel = formatDateRange(
                  exam.start_date,
                  exam.end_date,
                  timeZone
                )

                return (
                  <li key={exam.id}>
                    <Link
                      href={`/exams/${encodeURIComponent(exam.id)}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/30 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {exam.title}
                          </p>
                          <Badge
                            variant={statusMeta.variant}
                            className="px-2 py-0.5 text-[10px]"
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                          <span>{formatExamType(exam.exam_type)}</span>
                          <span aria-hidden="true" className="text-border">
                            •
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <CalendarIcon
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                            {dateLabel}
                          </span>
                        </div>
                      </div>
                      <ArrowRightIcon
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Official Recent Examination Results */}
        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Recent Exam Results
              </p>
              <Badge variant="secondary" className="px-2 py-0.5 text-[10px]">
                Official
              </Badge>
            </div>
            {!dashboardLoading && recentResults.length > 0 ? (
              <Link
                href="/exams/results"
                className="text-[11px] font-medium text-primary hover:underline"
              >
                All Results
              </Link>
            ) : null}
          </div>

          {dashboardLoading ? (
            <DashboardSectionSkeleton rows={2} />
          ) : recentResults.length === 0 ? (
            <DashboardSectionEmpty
              icon={AwardIcon}
              tone="primary"
              title="No published results yet"
              description="Official examination results will appear here once published by your institute."
            />
          ) : (
            <ul className="space-y-2">
              {recentResults.map((result) => {
                const statusMeta = formatResultStatus(result.status)
                const dateLabel = formatInstituteDate(result.date, timeZone)
                const hasMarks =
                  result.obtained_marks !== null &&
                  result.maximum_marks !== null

                return (
                  <li key={result.id}>
                    <Link
                      href={`/exams/results/${encodeURIComponent(result.exam_id)}`}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/30 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {result.title}
                          </p>
                          <Badge
                            variant={statusMeta.variant}
                            className="px-2 py-0.5 text-[10px]"
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                          <span>{formatExamType(result.examination_type)}</span>
                          {dateLabel ? (
                            <>
                              <span aria-hidden="true" className="text-border">
                                •
                              </span>
                              <span className="tabular-nums">{dateLabel}</span>
                            </>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {formatPercentage(result.percentage)}
                        </span>
                        {hasMarks ? (
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {result.obtained_marks}/{result.maximum_marks} marks
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
            )}
          </div>
          </>
        ) : null}

        {/* Practice Tests (strictly separated per Decision [003]) */}
        <div
          className={
            dashboardError ? "space-y-2.5" : "space-y-2.5 border-t border-border pt-4"
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Practice Tests
              </p>
              <Badge variant="info" className="px-2 py-0.5 text-[10px]">
                Practice Only
              </Badge>
            </div>
            <div className="flex items-center gap-2.5">
              {practiceTotal > practiceItems.length ? (
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  Showing {practiceItems.length} of {practiceTotal}
                </span>
              ) : null}
              <Link
                href="/exams/practice"
                className="text-[11px] font-semibold text-primary hover:underline"
              >
                View all
              </Link>
            </div>
          </div>

          {practiceTests.isLoading ? (
            <DashboardSectionSkeleton rows={2} />
          ) : mappedPracticeError ? (
            <DashboardSectionError
              title={mappedPracticeError.title}
              message={mappedPracticeError.message}
              retryable={mappedPracticeError.retryable}
              onRetry={practiceTests.refetch}
              isRetrying={practiceTests.isFetching}
            />
          ) : practiceItems.length === 0 ? (
            <DashboardSectionEmpty
              icon={ClipboardCheckIcon}
              tone="purple"
              title="No active practice tests"
              description="Open practice tests assigned to your active enrollments will appear here."
            />
          ) : (
            <ul className="space-y-2">
              {practiceItems.map((test) => {
                const statusMeta = formatPracticeStatus(test.status)
                const endsAt = formatInstituteDateTime(
                  test.availability_ends_at,
                  timeZone
                )
                const subjectSummary = test.subjects
                  .map((subject) => subject.title)
                  .join(", ")

                return (
                  <li key={test.id}>
                    <Link
                      href={`/exams/practice/${encodeURIComponent(test.id)}`}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/30 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {test.name}
                          </p>
                          <Badge
                            variant={statusMeta.variant}
                            className="px-2 py-0.5 text-[11px]"
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                          {subjectSummary ? (
                            <span className="truncate">{subjectSummary}</span>
                          ) : null}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <LayersIcon className="size-3" aria-hidden="true" />
                            {test.total_questions} Qs • {test.maximum_marks}{" "}
                            marks
                          </span>
                          {test.duration_minutes !== null ? (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <ClockIcon className="size-3" aria-hidden="true" />
                              {test.duration_minutes} min
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                          {endsAt ? <span>Closes {endsAt}</span> : null}
                          <span className="tabular-nums">
                            {test.remaining_attempts === null
                              ? "Unlimited attempts"
                              : `${test.remaining_attempts} ${
                                  test.remaining_attempts === 1
                                    ? "attempt"
                                    : "attempts"
                                } left`}
                          </span>
                          {test.personal_best_percentage !== null ? (
                            <span className="font-medium text-foreground tabular-nums">
                              Best{" "}
                              {formatPercentage(test.personal_best_percentage)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <ArrowRightIcon
                        className="hidden size-4 shrink-0 text-muted-foreground sm:block"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
