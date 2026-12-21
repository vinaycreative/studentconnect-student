"use client"

import Link from "next/link"
import {
  ArrowLeftIcon,
  ClipboardCheckIcon,
  ClockIcon,
  LayersIcon,
  TargetIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  useDashboardPracticeProgress,
  useDashboardPracticeTests,
} from "@/features/dashboard/hooks/use-dashboard-data"
import {
  formatInstituteDateTime,
  formatPercentage,
  formatPracticeStatus,
  mapDashboardSectionError,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"

export function PracticeTestsView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  const practiceTestsQuery = useDashboardPracticeTests(
    activeInstituteId,
    canQuery
  )
  const practiceProgressQuery = useDashboardPracticeProgress(
    activeInstituteId,
    canQuery
  )

  const items = practiceTestsQuery.data?.items ?? []
  const total = practiceTestsQuery.data?.total ?? 0
  const progress = practiceProgressQuery.data
  const testsError = practiceTestsQuery.isError
    ? mapDashboardSectionError(practiceTestsQuery.error)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams" className="hover:text-foreground">
          Examinations
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Practice Tests</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2 lg:flex-col lg:gap-0.5">
          <Link
            href="/exams"
            aria-label="Back to Examinations"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
                Practice Tests
              </h1>
              <Badge variant="info" className="rounded-md px-2 py-0.5 text-[11px]">
                Practice Only
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Self-paced practice tests are kept separate from formal
              examinations, official results, and rankings.
            </p>
          </div>
        </div>

        <Link
          href="/exams"
          className="hidden text-xs font-semibold text-primary hover:underline lg:inline-flex"
        >
          Go to My Examinations →
        </Link>
      </div>

      {/* Practice progress summary strip */}
      {progress ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SummaryTile
            label="Practice Tests"
            value={String(progress.practice_test_count)}
          />
          <SummaryTile
            label="Completed Attempts"
            value={String(progress.completed_attempt_count)}
          />
          <SummaryTile
            label="Avg. Score"
            value={
              progress.completed_attempt_count > 0
                ? formatPercentage(progress.average_percentage)
                : "—"
            }
          />
          <SummaryTile
            label="Accuracy"
            value={
              progress.completed_attempt_count > 0
                ? formatPercentage(progress.accuracy_percentage)
                : "—"
            }
          />
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheckIcon
              className="size-4 text-primary"
              aria-hidden="true"
            />
            <span>Available Practice Tests</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {practiceTestsQuery.isLoading ? (
            <DashboardSectionSkeleton rows={3} />
          ) : testsError ? (
            <DashboardSectionError
              title={testsError.title}
              message={testsError.message}
              retryable={testsError.retryable}
              onRetry={() => void practiceTestsQuery.refetch()}
              isRetrying={practiceTestsQuery.isFetching}
            />
          ) : items.length === 0 ? (
            <DashboardSectionEmpty
              icon={TargetIcon}
              tone="purple"
              title="No active practice tests"
              description="Practice tests assigned to your active enrollments will appear here. Formal examinations live under My Examinations."
            />
          ) : (
            <div className="space-y-2.5">
              {items.map((test) => {
                const statusMeta = formatPracticeStatus(test.status)
                const endsAt = formatInstituteDateTime(
                  test.availability_ends_at,
                  timeZone
                )
                const subjectSummary = test.subjects
                  .map((subject) => subject.title)
                  .join(", ")

                return (
                  <div
                    key={test.id}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-surface-subtle p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {test.name}
                        </p>
                        <Badge
                          variant={statusMeta.variant}
                          className="rounded-md px-2 py-0.5 text-[11px]"
                        >
                          {statusMeta.label}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {subjectSummary ? <span>{subjectSummary}</span> : null}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <LayersIcon className="size-3.5" aria-hidden="true" />
                          {test.total_questions} Qs • {test.maximum_marks} marks
                        </span>
                        {test.duration_minutes !== null ? (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <ClockIcon className="size-3.5" aria-hidden="true" />
                            {test.duration_minutes} min
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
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

                    <Badge
                      variant="secondary"
                      className="self-start rounded-md px-2.5 py-1 text-[11px] sm:self-center"
                    >
                      Practice runner coming soon
                    </Badge>
                  </div>
                )
              })}

              {total > items.length ? (
                <p className="pt-1 text-xs text-muted-foreground tabular-nums">
                  Showing {items.length} of {total} practice tests.
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:shadow-none">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold text-foreground tabular-nums">
        {value}
      </p>
    </div>
  )
}
