"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  Loader2Icon,
  PlayIcon,
  SearchIcon,
  TrendingUpIcon,
} from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Button } from "@/components/ui/button"
import { formatPercentage } from "@/features/dashboard/utils"
import { isAttemptExpired } from "@/features/exams/attempt-utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import type { CompetitiveAttemptPayload } from "@/features/exams/types"
import { formatMarksNumber } from "@/features/exams/utils"
import {
  usePracticeAttemptHistory,
  usePracticeTests,
  useStartOrResumePracticeMutation,
} from "@/features/practice/hooks/use-practice-data"
import {
  computeAccuracyPercentage,
  computePracticeImprovement,
  formatElapsedTime,
  mapPracticeError,
} from "@/features/practice/utils"
import { cn } from "@/lib/utils"

export function PracticeCompletionView({
  instituteId,
  testId,
  payload,
}: {
  instituteId: string
  testId: string
  payload: CompetitiveAttemptPayload
}) {
  const router = useRouter()
  const { isWritable } = useActiveInstituteContext()
  const { attempt, exam } = payload
  const expired = isAttemptExpired(attempt)
  const result = attempt.result

  const historyQuery = usePracticeAttemptHistory(instituteId, testId, true)
  const testsQuery = usePracticeTests(instituteId, { limit: 100, offset: 0 }, true)
  const retryMutation = useStartOrResumePracticeMutation(instituteId, testId)

  const retryLockRef = React.useRef(false)
  const [retryError, setRetryError] = React.useState<string | null>(null)

  const testMeta = testsQuery.data?.practiceTests.find((t) => t.id === testId)
  const canRetry =
    !testMeta ||
    testMeta.remaining_attempts === null ||
    testMeta.remaining_attempts > 0

  const improvement = React.useMemo(
    () =>
      historyQuery.data
        ? computePracticeImprovement(historyQuery.data.attempts, attempt.id)
        : null,
    [historyQuery.data, attempt.id]
  )

  const accuracy = computeAccuracyPercentage(
    result?.correct_answers,
    result?.incorrect_answers
  )
  const timeTaken = formatElapsedTime(attempt.started_at, result?.submitted_at)

  const reviewHref = `/exams/practice/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attempt.id)}/review`
  const detailHref = `/exams/practice/${encodeURIComponent(testId)}`

  const handleRetry = async () => {
    if (retryLockRef.current || retryMutation.isPending) {
      return
    }
    retryLockRef.current = true
    setRetryError(null)
    try {
      const nextAttempt = await retryMutation.mutateAsync(undefined)
      router.push(
        `/exams/practice/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(nextAttempt.attempt.id)}`
      )
    } catch (error) {
      const mapped = mapPracticeError(error)
      setRetryError(mapped.message)
      retryLockRef.current = false
    }
  }

  return (
    <div className="min-h-dvh bg-background px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-[740px] space-y-4">
        {/* Breadcrumb matching top-right reference */}
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"
        >
          <Link href="/exams/practice" className="hover:text-foreground">
            Practice Tests
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={detailHref} className="truncate hover:text-foreground">
            {exam.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-foreground">Result</span>
        </nav>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg dark:shadow-none">
          <div className="flex flex-col items-center px-5 py-8 text-center sm:px-8 sm:py-10">
            <TrophyCelebrationIllustration />

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              {expired ? "Practice Time Expired" : "Practice Completed!"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground sm:text-[15px]">
              {expired
                ? "Your answers were finalized automatically. Here's your summary."
                : "Great job! Here's your performance summary."}
            </p>

            {/* 5-Column Stat Strip matching UI reference exactly */}
            <div className="mt-7 w-full overflow-hidden rounded-2xl border border-border bg-surface-subtle/60">
              <div className="grid grid-cols-2 divide-y divide-border sm:grid-cols-5 sm:divide-x sm:divide-y-0">
                <ResultStat
                  label="Your Score"
                  value={
                    result &&
                    result.obtained_marks !== null &&
                    result.maximum_marks !== null
                      ? `${formatMarksNumber(result.obtained_marks)} / ${formatMarksNumber(result.maximum_marks)}`
                      : "—"
                  }
                  className="col-span-2 sm:col-span-1"
                />
                <ResultStat
                  label="Percentage"
                  value={
                    result?.percentage !== null && result?.percentage !== undefined
                      ? formatPercentage(result.percentage)
                      : "—"
                  }
                  tone="success"
                />
                <ResultStat
                  label="Correct"
                  value={
                    result?.correct_answers !== null &&
                    result?.correct_answers !== undefined
                      ? String(result.correct_answers)
                      : "—"
                  }
                  tone="success"
                />
                <ResultStat
                  label="Incorrect"
                  value={
                    result?.incorrect_answers !== null &&
                    result?.incorrect_answers !== undefined
                      ? String(result.incorrect_answers)
                      : "—"
                  }
                  tone="error"
                />
                <ResultStat
                  label="Unanswered"
                  value={
                    result?.unanswered_questions !== null &&
                    result?.unanswered_questions !== undefined
                      ? String(result.unanswered_questions)
                      : "—"
                  }
                />
              </div>
            </div>

            {/* Extra authoritative backend metrics */}
            {accuracy !== null || timeTaken ? (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground tabular-nums">
                {accuracy !== null ? <span>Accuracy: {accuracy}%</span> : null}
                {timeTaken ? <span>Time taken: {timeTaken}</span> : null}
                <span>Attempt #{attempt.attempt_number}</span>
              </div>
            ) : null}

            {/* Real Improvement Banner (strictly computed from earlier backend attempts) */}
            {improvement ? (
              <div
                className={cn(
                  "mt-5 flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left",
                  improvement.deltaMarks > 0
                    ? "border-success/25 bg-success-soft/75 text-success-soft-foreground"
                    : "border-info/25 bg-info-soft/65 text-info-soft-foreground"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                    improvement.deltaMarks > 0
                      ? "bg-success/15 text-success-soft-foreground"
                      : "bg-info/15 text-info-soft-foreground"
                  )}
                  aria-hidden="true"
                >
                  <TrendingUpIcon className="size-4" />
                </span>
                <div className="text-xs leading-relaxed sm:text-sm">
                  {improvement.deltaMarks > 0 ? (
                    <>
                      <p className="font-bold tabular-nums">
                        Improved by {formatMarksNumber(improvement.deltaMarks)}{" "}
                        {improvement.deltaMarks === 1 ? "mark" : "marks"} (from{" "}
                        {formatMarksNumber(improvement.previousBestMarks)} /{" "}
                        {formatMarksNumber(improvement.maximumMarks)} to{" "}
                        {formatMarksNumber(improvement.currentMarks)} /{" "}
                        {formatMarksNumber(improvement.maximumMarks)})
                      </p>
                      <p className="text-xs opacity-85">
                        Keep it up! You&apos;re making great progress.
                      </p>
                    </>
                  ) : improvement.deltaMarks === 0 ? (
                    <p className="font-semibold tabular-nums">
                      Matched your previous best score of{" "}
                      {formatMarksNumber(improvement.previousBestMarks)} /{" "}
                      {formatMarksNumber(improvement.maximumMarks)}.
                    </p>
                  ) : (
                    <p className="font-semibold tabular-nums">
                      Previous best score:{" "}
                      {formatMarksNumber(improvement.previousBestMarks)} /{" "}
                      {formatMarksNumber(improvement.maximumMarks)}. Review your
                      answers to spot areas to strengthen.
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            {retryError ? (
              <div
                role="alert"
                className="mt-4 flex w-full items-start gap-2 rounded-xl border border-error/30 bg-error-soft px-3.5 py-2.5 text-left text-xs text-error-soft-foreground"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{retryError}</span>
              </div>
            ) : null}

            {/* Primary Actions matching reference */}
            <div className="mt-7 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              <Link
                href={reviewHref}
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "h-11 w-full"
                )}
              >
                <SearchIcon className="size-4" aria-hidden="true" />
                <span>Review Answers</span>
              </Link>

              {canRetry ? (
                <Button
                  type="button"
                  onClick={() => void handleRetry()}
                  disabled={retryMutation.isPending || !isWritable}
                  className="h-11 w-full"
                >
                  {retryMutation.isPending ? (
                    <>
                      <Loader2Icon
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Starting...</span>
                    </>
                  ) : (
                    <>
                      <PlayIcon className="size-4" aria-hidden="true" />
                      <span>Attempt Again</span>
                    </>
                  )}
                </Button>
              ) : (
                <Link
                  href="/exams/practice"
                  className={cn(
                    buttonVariants({ variant: "default", size: "default" }),
                    "h-11 w-full"
                  )}
                >
                  Back to Practice Tests
                </Link>
              )}
            </div>
            {canRetry && !isWritable ? (
              <p role="status" className="mt-2.5 text-center text-xs text-muted-foreground">
                Examination participation is temporarily unavailable. Please contact your institute for assistance.
              </p>
            ) : null}

            <Link
              href="/exams/practice"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
              <span>Return to Practice Library</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function ResultStat({
  label,
  value,
  tone = "default",
  className,
}: {
  label: string
  value: string
  tone?: "default" | "success" | "error"
  className?: string
}) {
  return (
    <div className={cn("px-3 py-4 text-center", className)}>
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-xl font-bold tabular-nums",
          tone === "success"
            ? "text-success-soft-foreground"
            : tone === "error"
              ? "text-error-soft-foreground"
              : "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  )
}

function TrophyCelebrationIllustration() {
  return (
    <div
      className="relative flex h-28 w-44 items-center justify-center"
      aria-hidden="true"
    >
      <svg viewBox="0 0 180 112" className="size-full overflow-visible" fill="none">
        <circle cx="34" cy="28" r="3" className="fill-primary/55" />
        <circle cx="146" cy="30" r="3" className="fill-warning/75" />
        <circle cx="156" cy="60" r="2.5" className="fill-success/65" />
        <circle cx="24" cy="64" r="2.5" className="fill-purple-soft-foreground/55" />
        <rect
          x="46"
          y="12"
          width="7"
          height="3"
          rx="1.5"
          transform="rotate(-28 46 12)"
          className="fill-warning/75"
        />
        <rect
          x="128"
          y="16"
          width="7"
          height="3"
          rx="1.5"
          transform="rotate(28 128 16)"
          className="fill-primary/65"
        />
        <rect
          x="138"
          y="78"
          width="6"
          height="3"
          rx="1.5"
          transform="rotate(-18 138 78)"
          className="fill-success/65"
        />
        <rect
          x="36"
          y="80"
          width="6"
          height="3"
          rx="1.5"
          transform="rotate(18 36 80)"
          className="fill-purple-soft-foreground/65"
        />

        <ellipse cx="90" cy="96" rx="42" ry="7" className="fill-warning/15" />

        {/* Handles */}
        <path
          d="M66 32H54C54 47 61 54 70 54"
          className="stroke-warning"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M114 32H126C126 47 119 54 110 54"
          className="stroke-warning"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Cup */}
        <path
          d="M64 24H116V46C116 61.5 104.5 72 90 72C75.5 72 64 61.5 64 46V24Z"
          className="fill-warning"
        />
        <path
          d="M71 29H82V46C82 54 85 60 89 65C78 63 71 55 71 45V29Z"
          className="fill-white/25"
        />
        {/* Stem & Base */}
        <rect x="84" y="70" width="12" height="14" rx="2" className="fill-warning" />
        <rect x="68" y="82" width="44" height="10" rx="5" className="fill-warning" />
      </svg>
    </div>
  )
}
