"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  BarChart3Icon,
  ClockIcon,
  EyeIcon,
  HistoryIcon,
  LayersIcon,
  ListChecksIcon,
  Loader2Icon,
  PlayIcon,
  RefreshCwIcon,
  RepeatIcon,
  TrophyIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDateTime,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { isValidUuid } from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  usePracticeAttemptHistory,
  usePracticeTests,
  useStartOrResumePracticeMutation,
} from "@/features/practice/hooks/use-practice-data"
import type {
  PracticeAttemptHistoryItem,
  PracticeTest,
} from "@/features/practice/types"
import {
  computeAccuracyPercentage,
  findBestCompletedAttempt,
  formatElapsedTime,
  formatPracticeAttemptLimit,
  formatPracticeDuration,
  formatScoreRatio,
  mapPracticeError,
} from "@/features/practice/utils"
import { cn } from "@/lib/utils"

export function PracticeDetailView({ testId }: { testId: string }) {
  const { activeInstituteId, isTransitioning, institute, isWritable } =
    useActiveInstituteContext()
  const isValidId = isValidUuid(testId)
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <PracticeDetailContent
      key={`${activeInstituteId}:${testId}`}
      instituteId={activeInstituteId}
      testId={testId}
      isValidId={isValidId}
      isTransitioning={isTransitioning}
      isWritable={isWritable}
      timeZone={timeZone}
    />
  )
}

function PracticeDetailContent({
  instituteId,
  testId,
  isValidId,
  isTransitioning,
  isWritable,
  timeZone,
}: {
  instituteId: string
  testId: string
  isValidId: boolean
  isTransitioning: boolean
  isWritable: boolean
  timeZone: string
}) {
  const router = useRouter()
  const canQuery = Boolean(instituteId) && !isTransitioning && isValidId

  const testsQuery = usePracticeTests(
    instituteId,
    { limit: 100, offset: 0 },
    canQuery
  )
  const historyQuery = usePracticeAttemptHistory(instituteId, testId, canQuery)
  const startMutation = useStartOrResumePracticeMutation(instituteId, testId)

  const submitLockRef = React.useRef(false)
  const [actionError, setActionError] = React.useState<string | null>(null)

  const test: PracticeTest | null = React.useMemo(
    () =>
      testsQuery.data?.practiceTests.find((item) => item.id === testId) ?? null,
    [testsQuery.data?.practiceTests, testId]
  )

  const history = React.useMemo(
    () => historyQuery.data?.attempts ?? [],
    [historyQuery.data?.attempts]
  )
  const examName = test?.name ?? historyQuery.data?.exam.name ?? null
  const inProgressAttempt = history.find((item) => item.status === "in_progress")
  const bestAttempt = findBestCompletedAttempt(history)

  const canStartNew = Boolean(
    test &&
      (inProgressAttempt ||
        test.remaining_attempts === null ||
        test.remaining_attempts > 0)
  )

  const handleStartOrResume = async () => {
    if (submitLockRef.current || startMutation.isPending) {
      return
    }
    submitLockRef.current = true
    setActionError(null)

    try {
      // If an active attempt already exists in history, go directly to it without POST
      if (inProgressAttempt) {
        router.push(
          `/exams/practice/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(inProgressAttempt.id)}`
        )
        return
      }
      const payload = await startMutation.mutateAsync(undefined)
      router.push(
        `/exams/practice/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(payload.attempt.id)}`
      )
    } catch (error) {
      const mapped = mapPracticeError(error)
      setActionError(mapped.message)
      submitLockRef.current = false
    }
  }

  if (!isValidId) {
    return (
      <div className="space-y-4">
        <BackToPracticeLink />
        <DashboardSectionError
          title="Invalid practice test link"
          message="The requested practice test identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (testsQuery.isLoading && historyQuery.isLoading) {
    return (
      <div className="space-y-4">
        <DashboardSectionSkeleton rows={5} />
      </div>
    )
  }

  if (!test && historyQuery.isError) {
    const mapped = mapPracticeError(historyQuery.error)
    return (
      <div className="space-y-4">
        <BackToPracticeLink />
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => {
            void testsQuery.refetch()
            void historyQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (!examName) {
    return (
      <div className="space-y-4">
        <BackToPracticeLink />
        <DashboardSectionError
          title="Practice test unavailable"
          message="This practice test could not be found or is no longer open for your enrollment."
          retryable={false}
        />
      </div>
    )
  }

  const instructions = buildPracticeInstructions(test)
  const durationLabel = test
    ? formatPracticeDuration(test.duration_minutes)
    : "As configured"
  const attemptLimitLabel = test
    ? formatPracticeAttemptLimit(test.attempt_limit)
    : "As configured"
  const bestScoreText = bestAttempt
    ? formatScoreRatio(bestAttempt.obtained_marks, bestAttempt.maximum_marks)
    : null
  const bestPercentText =
    bestAttempt?.percentage !== null && bestAttempt?.percentage !== undefined
      ? formatPercentage(bestAttempt.percentage)
      : test?.personal_best_percentage !== null &&
          test?.personal_best_percentage !== undefined
        ? formatPercentage(test.personal_best_percentage)
        : null
  const totalAttemptsCount = test?.attempt_count ?? history.length
  const endsAtLabel = test?.availability_ends_at
    ? formatInstituteDateTime(test.availability_ends_at, timeZone)
    : null

  const ctaLabel = inProgressAttempt
    ? "Resume Attempt"
    : totalAttemptsCount > 0
      ? "Attempt Again"
      : "Start Practice"

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Breadcrumb matching UI reference */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams/practice" className="hover:text-foreground">
          Practice Tests
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-foreground">{examName}</span>
      </nav>

      {/* Main Details Card matching top-middle UI reference */}
      <Card>
        <CardContent className="divide-y divide-border p-0">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <Link
                href="/exams/practice"
                aria-label="Back to Practice Tests"
                className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
              >
                <ArrowLeftIcon className="size-5" aria-hidden="true" />
              </Link>
              <div className="min-w-0 space-y-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {examName}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="info"
                    className="rounded-md px-2.5 py-0.5 text-[11px]"
                  >
                    Practice Test
                  </Badge>
                  {test?.subjects.map((subject) => (
                    <Badge
                      key={subject.id}
                      variant="secondary"
                      className="rounded-md px-2.5 py-0.5 text-[11px] font-medium"
                    >
                      {subject.title}
                    </Badge>
                  ))}
                  {endsAtLabel ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Open until {endsAtLabel}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div
              className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary sm:flex"
              aria-hidden="true"
            >
              <LayersIcon className="size-7" strokeWidth={1.8} />
            </div>
          </div>

          {/* Test Overview 4-Col Grid */}
          {test ? (
            <section className="space-y-3 p-5 sm:p-6">
              <h2 className="text-sm font-bold text-foreground">
                Test Overview
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <OverviewStat
                  icon={ListChecksIcon}
                  value={String(test.total_questions)}
                  label="Questions"
                />
                <OverviewStat
                  icon={TrophyIcon}
                  value={formatMarksNumber(test.maximum_marks)}
                  label="Marks"
                />
                <OverviewStat
                  icon={ClockIcon}
                  value={
                    test.duration_minutes ? String(test.duration_minutes) : "Untimed"
                  }
                  label={
                    test.duration_minutes
                      ? test.duration_minutes === 1
                        ? "Minute"
                        : "Minutes"
                      : "Self-paced"
                  }
                />
                <OverviewStat
                  icon={RepeatIcon}
                  value={
                    test.attempt_limit === null
                      ? "Unlimited"
                      : String(test.attempt_limit)
                  }
                  label="Attempts"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {attemptLimitLabel}
                {test.remaining_attempts !== null
                  ? ` • ${test.remaining_attempts} remaining`
                  : ""}
                {" • "}
                {durationLabel}
              </p>
            </section>
          ) : null}

          {/* Instructions */}
          <section className="space-y-2.5 p-5 sm:p-6">
            <h2 className="text-sm font-bold text-foreground">Instructions</h2>
            {test?.description ? (
              <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                {test.description}
              </p>
            ) : null}
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85">
              {instructions.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          </section>

          {/* Your Performance Bar + Primary CTA matching reference */}
          <section className="space-y-3 p-5 sm:p-6">
            <h2 className="text-sm font-bold text-foreground">
              Your Performance
            </h2>
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:gap-10">
                <div className="flex items-center gap-3">
                  <BarChart3Icon
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Best Score
                    </p>
                    <p className="text-sm font-bold text-foreground tabular-nums sm:text-base">
                      {bestScoreText && bestPercentText
                        ? `${bestScoreText} (${bestPercentText})`
                        : bestPercentText ?? "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <RefreshCwIcon
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Attempts
                    </p>
                    <p className="text-sm font-bold text-foreground tabular-nums sm:text-base">
                      {totalAttemptsCount}
                    </p>
                  </div>
                </div>
              </div>

              {test && canStartNew ? (
                <>
                  <Button
                    type="button"
                    onClick={() => void handleStartOrResume()}
                    disabled={startMutation.isPending || !isWritable}
                    className="h-11 w-full sm:w-auto sm:min-w-[180px]"
                  >
                    {startMutation.isPending ? (
                      <>
                        <Loader2Icon
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Opening...</span>
                      </>
                    ) : (
                      <>
                        <PlayIcon className="size-4" aria-hidden="true" />
                        <span>{ctaLabel}</span>
                      </>
                    )}
                  </Button>
                  {!isWritable ? (
                    <p role="status" className="text-xs text-muted-foreground">
                      Examination participation is temporarily unavailable. Please contact your institute for assistance.
                    </p>
                  ) : null}
                </>
              ) : (
                <Badge
                  variant="secondary"
                  className="self-start rounded-lg px-3 py-1.5 text-xs sm:self-center"
                >
                  {test && test.remaining_attempts === 0
                    ? "Attempt limit reached"
                    : "Currently unavailable"}
                </Badge>
              )}
            </div>

            {actionError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-soft px-3.5 py-2.5 text-xs text-error-soft-foreground sm:text-sm"
              >
                <AlertCircleIcon
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{actionError}</span>
              </div>
            ) : null}
          </section>
        </CardContent>
      </Card>

      {/* Attempt History Card */}
      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <HistoryIcon className="size-4.5 text-primary" aria-hidden="true" />
              <span>Attempt History</span>
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {history.length}{" "}
              {history.length === 1 ? "attempt" : "attempts"}
            </span>
          </div>

          {historyQuery.isLoading ? (
            <DashboardSectionSkeleton rows={3} />
          ) : historyQuery.isError ? (
            <DashboardSectionError
              title="Could not load attempt history"
              message="Please retry to load your previous practice attempts."
              retryable
              onRetry={() => void historyQuery.refetch()}
            />
          ) : history.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-surface-subtle/60 px-4 py-6 text-center text-sm text-muted-foreground">
              You have not attempted this practice test yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((attempt) => (
                <AttemptHistoryRow
                  key={attempt.id}
                  testId={testId}
                  attempt={attempt}
                  timeZone={timeZone}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function AttemptHistoryRow({
  testId,
  attempt,
  timeZone,
}: {
  testId: string
  attempt: PracticeAttemptHistoryItem
  timeZone: string
}) {
  const isCompleted =
    attempt.status === "evaluated" || attempt.status === "expired"
  const isActive = attempt.status === "in_progress"
  const scoreText = formatScoreRatio(
    attempt.obtained_marks,
    attempt.maximum_marks
  )
  const accuracy = computeAccuracyPercentage(
    attempt.correct_answers,
    attempt.incorrect_answers
  )
  const timeTaken = formatElapsedTime(attempt.started_at, attempt.submitted_at)
  const dateLabel = formatInstituteDateTime(
    attempt.submitted_at ?? attempt.started_at,
    timeZone
  )

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-subtle p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-foreground tabular-nums">
            Attempt #{attempt.attempt_number}
          </span>
          <Badge
            variant={
              isCompleted
                ? attempt.status === "expired"
                  ? "warning"
                  : "success"
                : "info"
            }
            className="rounded-md px-2 py-0.5 text-[11px]"
          >
            {attempt.status === "evaluated"
              ? "Completed"
              : attempt.status === "expired"
                ? "Expired"
                : isActive
                  ? "In Progress"
                  : attempt.status}
          </Badge>
          {dateLabel ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {dateLabel}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
          {scoreText ? (
            <span>
              Score:{" "}
              <strong className="font-semibold text-foreground">
                {scoreText}
              </strong>
              {attempt.percentage !== null
                ? ` (${formatPercentage(attempt.percentage)})`
                : ""}
            </span>
          ) : null}
          {accuracy !== null ? (
            <span>Accuracy: {accuracy}%</span>
          ) : null}
          {timeTaken ? <span>Time: {timeTaken}</span> : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isActive ? (
          <Link
            href={`/exams/practice/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attempt.id)}`}
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "h-9"
            )}
          >
            <PlayIcon className="size-3.5" aria-hidden="true" />
            <span>Resume</span>
          </Link>
        ) : isCompleted ? (
          <Link
            href={`/exams/practice/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attempt.id)}/review`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-9"
            )}
          >
            <EyeIcon className="size-3.5" aria-hidden="true" />
            <span>Review Answers</span>
          </Link>
        ) : null}
      </div>
    </div>
  )
}

function OverviewStat({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>
  value: string
  label: string
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 size-4.5 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-sm font-bold text-foreground tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

function BackToPracticeLink() {
  return (
    <Link
      href="/exams/practice"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Practice Tests</span>
    </Link>
  )
}

function buildPracticeInstructions(test: PracticeTest | null): string[] {
  const lines = [
    "This is a practice test to help you improve your understanding.",
    "Answers are saved automatically as you select or change options.",
    "You can review your answers, correct solutions, and explanations after submission.",
  ]
  if (!test || test.attempt_limit === null) {
    lines.splice(1, 0, "You can attempt this test multiple times.")
  } else if (test.attempt_limit === 1) {
    lines.splice(1, 0, "This practice test allows 1 attempt.")
  } else {
    lines.splice(
      1,
      0,
      `This practice test allows up to ${test.attempt_limit} attempts.`
    )
  }
  if (test?.duration_minutes === null) {
    lines.push("This practice test is untimed — take it at your own pace.")
  } else if (test?.duration_minutes) {
    lines.push(
      `This practice test has a ${test.duration_minutes}-minute timer. It submits automatically when time expires.`
    )
  }
  return lines
}
