"use client"

import Link from "next/link"
import {
  CalendarIcon,
  ClockIcon,
  FileTextIcon,
  TrophyIcon,
} from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  getFinalizedAttemptStatusLabel,
  isAttemptExpired,
} from "@/features/exams/attempt-utils"
import { ExamBrandWordmark } from "@/features/exams/components/exam-start-dialog"
import type { CompetitiveAttemptPayload } from "@/features/exams/types"
import {
  formatInstituteDateTime,
  formatMarksNumber,
} from "@/features/exams/utils"
import { cn } from "@/lib/utils"

type ExamCompletionViewProps = {
  payload: CompetitiveAttemptPayload
  timeZone: string
}

export function ExamCompletionView({
  payload,
  timeZone,
}: ExamCompletionViewProps) {
  const { attempt, exam } = payload
  const expired = isAttemptExpired(attempt)
  const result = attempt.result
  const hasVisibleScore =
    result !== undefined &&
    result.obtained_marks !== null &&
    result.maximum_marks !== null

  const submittedAtLabel = result?.submitted_at
    ? formatInstituteDateTime(result.submitted_at, timeZone)
    : null
  const statusLabel = getFinalizedAttemptStatusLabel(attempt.status)
  const detailHref = `/exams/${encodeURIComponent(exam.id)}`

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-8 sm:px-6">
      <div className="w-full max-w-[680px] overflow-hidden rounded-2xl border border-border bg-card shadow-lg dark:shadow-none">
        {/* Header Bar matching UI reference */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 sm:px-6">
          <ExamBrandWordmark />
        </div>

        {/* Main Content */}
        <div className="flex flex-col items-center px-5 py-8 text-center sm:px-8 sm:py-10">
          {/* Celebratory laptop + check illustration (or clock variant on expiry) */}
          <CompletionIllustration expired={expired} />

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
            {expired
              ? "Examination Time Expired"
              : "Exam Submitted Successfully!"}
          </h1>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {expired
              ? "The deadline has passed and your recorded answers have been finalized for "
              : "Your answers have been submitted for "}
            <strong className="font-semibold text-foreground">{exam.name}</strong>.
          </p>

          {/* 3-Column Summary Card matching UI reference exactly */}
          <div className="mt-7 w-full overflow-hidden rounded-2xl border border-border bg-surface-subtle/70">
            <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {/* Submitted On */}
              <div className="flex items-center gap-3 px-4 py-4 text-left sm:justify-center">
                <CalendarIcon
                  className="size-5 shrink-0 text-foreground/75"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Submitted On
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                    {submittedAtLabel ?? "Recorded"}
                  </p>
                </div>
              </div>

              {/* Attempt Status */}
              <div className="flex items-center gap-3 px-4 py-4 text-left sm:justify-center">
                <FileTextIcon
                  className="size-5 shrink-0 text-foreground/75"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Attempt Status
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-foreground">
                    {statusLabel}
                  </p>
                </div>
              </div>

              {/* Your Score (strictly gated by backend `attempt.result`) */}
              <div className="flex items-center gap-3 px-4 py-4 text-left sm:justify-center">
                {hasVisibleScore ? (
                  <TrophyIcon
                    className="size-5 shrink-0 text-foreground/75"
                    aria-hidden="true"
                  />
                ) : (
                  <ClockIcon
                    className="size-5 shrink-0 text-foreground/75"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Your Score
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                    {hasVisibleScore
                      ? `${formatMarksNumber(result.obtained_marks)} / ${formatMarksNumber(result.maximum_marks)}`
                      : "Result Pending"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Result availability note when score is withheld by policy */}
          {!hasVisibleScore ? (
            <p className="mt-4 max-w-md text-xs leading-relaxed text-muted-foreground">
              Your score will be available in the Examinations portal once
              results are released by your institute.
            </p>
          ) : null}

          {/* Action Buttons matching reference screenshot */}
          <div className="mt-7 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <Link
              href={
                hasVisibleScore
                  ? `/exams/results/${encodeURIComponent(exam.id)}?attemptId=${encodeURIComponent(attempt.id)}`
                  : detailHref
              }
              className={cn(
                buttonVariants({ variant: "outline", size: "default" }),
                "h-11 w-full"
              )}
            >
              {hasVisibleScore ? "View Result Details" : "View Exam Details"}
            </Link>
            <Link
              href="/exams"
              className={cn(
                buttonVariants({ variant: "default", size: "default" }),
                "h-11 w-full"
              )}
            >
              Back to Examinations
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function CompletionIllustration({ expired }: { expired: boolean }) {
  return (
    <div
      className="relative flex h-32 w-52 items-center justify-center"
      aria-hidden="true"
    >
      {/* Subtle confetti shapes matching reference */}
      <svg
        viewBox="0 0 220 130"
        className="size-full overflow-visible"
        fill="none"
      >
        <circle cx="36" cy="34" r="3" className="fill-primary/50" />
        <circle cx="186" cy="38" r="2.5" className="fill-warning/70" />
        <circle cx="196" cy="68" r="3" className="fill-success/55" />
        <circle cx="26" cy="76" r="2.5" className="fill-purple-soft-foreground/50" />
        <rect
          x="52"
          y="16"
          width="7"
          height="3"
          rx="1.5"
          transform="rotate(-25 52 16)"
          className="fill-warning/70"
        />
        <rect
          x="160"
          y="20"
          width="7"
          height="3"
          rx="1.5"
          transform="rotate(30 160 20)"
          className="fill-primary/60"
        />
        <rect
          x="170"
          y="86"
          width="6"
          height="3"
          rx="1.5"
          transform="rotate(-20 170 86)"
          className="fill-purple-soft-foreground/60"
        />
        <rect
          x="42"
          y="92"
          width="6"
          height="3"
          rx="1.5"
          transform="rotate(20 42 92)"
          className="fill-success/60"
        />

        {/* Soft glow ellipse */}
        <ellipse cx="110" cy="108" rx="68" ry="8" className="fill-primary/10" />

        {/* Laptop body */}
        <rect
          x="60"
          y="34"
          width="100"
          height="62"
          rx="8"
          className="fill-primary/15 stroke-primary/60"
          strokeWidth="2.5"
        />
        <rect
          x="66"
          y="40"
          width="88"
          height="50"
          rx="4"
          className="fill-primary-soft"
        />
        {/* Laptop base */}
        <path
          d="M46 98H174C174 103.5 169.5 106 164 106H56C50.5 106 46 103.5 46 98Z"
          className="fill-border stroke-primary/40"
          strokeWidth="1.5"
        />
        <rect
          x="96"
          y="98"
          width="28"
          height="3.5"
          rx="1.75"
          className="fill-primary/35"
        />

        {/* Status circle inside screen */}
        <circle
          cx="110"
          cy="65"
          r="21"
          className={expired ? "fill-warning" : "fill-success"}
        />
        {expired ? (
          <path
            d="M110 54V65.5L117 70"
            stroke="white"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M100.5 65.5L107 72L120.5 58.5"
            stroke="white"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  )
}
