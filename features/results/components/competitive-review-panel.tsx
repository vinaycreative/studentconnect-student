"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  BookmarkIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  InfoIcon,
  LockIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  extractContentParts,
  getOptionLetter,
  getQuestionTypeLabel,
  isMultipleChoiceQuestion,
  isValidUuid,
} from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { useCompetitiveAttemptReview } from "@/features/results/hooks/use-exam-results"
import type {
  CompetitiveReviewQuestion,
  ReviewFilter,
} from "@/features/results/types"
import {
  extractExplanationText,
  getCompetitiveReviewQuestionOutcome,
  mapReviewAccessError,
} from "@/features/results/utils"
import { cn } from "@/lib/utils"

export function CompetitiveReviewPanel({
  instituteId,
  examId,
  attemptId,
  scoreSummaryLabel,
}: {
  instituteId: string
  examId: string
  attemptId: string
  scoreSummaryLabel?: string | null
}) {
  const reviewQuery = useCompetitiveAttemptReview(
    instituteId,
    examId,
    attemptId,
    true
  )
  const [filter, setFilter] = React.useState<ReviewFilter>("all")
  const [selectedQuestionId, setSelectedQuestionId] = React.useState<
    string | null
  >(null)

  const questions = React.useMemo(
    () => reviewQuery.data?.questions ?? [],
    [reviewQuery.data?.questions]
  )

  const outcomes = React.useMemo(() => {
    const map = new Map<string, "correct" | "incorrect" | "unanswered">()
    for (const q of questions) {
      map.set(q.id, getCompetitiveReviewQuestionOutcome(q))
    }
    return map
  }, [questions])

  const counts = React.useMemo(() => {
    let correct = 0
    let incorrect = 0
    let unanswered = 0
    for (const o of outcomes.values()) {
      if (o === "correct") correct += 1
      else if (o === "incorrect") incorrect += 1
      else unanswered += 1
    }
    return { all: questions.length, correct, incorrect, unanswered }
  }, [questions.length, outcomes])

  const filteredQuestions = React.useMemo(() => {
    if (filter === "all") return questions
    return questions.filter((q) => outcomes.get(q.id) === filter)
  }, [questions, filter, outcomes])

  const activeIndex = React.useMemo(() => {
    if (filteredQuestions.length === 0) return 0
    if (!selectedQuestionId) return 0
    const idx = filteredQuestions.findIndex((q) => q.id === selectedQuestionId)
    return idx >= 0 ? idx : 0
  }, [filteredQuestions, selectedQuestionId])

  const activeQuestion = filteredQuestions[activeIndex] ?? null

  if (reviewQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <DashboardSectionSkeleton rows={5} />
      </div>
    )
  }

  if (reviewQuery.isError || !reviewQuery.data) {
    const mapped = mapReviewAccessError(reviewQuery.error)
    if (mapped.locked) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <LockIcon className="size-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">{mapped.title}</h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            {mapped.message}
          </p>
        </div>
      )
    }

    return (
      <DashboardSectionError
        title={mapped.title}
        message={mapped.message}
        retryable={mapped.retryable}
        onRetry={() => void reviewQuery.refetch()}
      />
    )
  }

  const goPrev = () => {
    const prev = filteredQuestions[activeIndex - 1]
    if (prev) setSelectedQuestionId(prev.id)
  }
  const goNext = () => {
    const next = filteredQuestions[activeIndex + 1]
    if (next) setSelectedQuestionId(next.id)
  }

  const activeGlobalIndex = activeQuestion
    ? questions.findIndex((q) => q.id === activeQuestion.id)
    : 0

  const activeOutcome = activeQuestion
    ? outcomes.get(activeQuestion.id) ?? "unanswered"
    : "unanswered"

  const filterTabs: ReadonlyArray<{
    id: ReviewFilter
    label: string
    count: number
    icon?: React.ComponentType<{ className?: string }>
    iconClass?: string
  }> = [
    { id: "all", label: "All", count: counts.all },
    {
      id: "correct",
      label: "Correct",
      count: counts.correct,
      icon: CheckCircle2Icon,
      iconClass: "text-success",
    },
    {
      id: "incorrect",
      label: "Incorrect",
      count: counts.incorrect,
      icon: XCircleIcon,
      iconClass: "text-error",
    },
    {
      id: "unanswered",
      label: "Unanswered",
      count: counts.unanswered,
      icon: CircleIcon,
      iconClass: "text-muted-foreground",
    },
  ]

  return (
    <div className="space-y-4">
      {/* Header strip on mobile + filter pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter reviewed questions"
          className="flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const active = filter === tab.id
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(tab.id)
                  setSelectedQuestionId(null)
                }}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-xs dark:shadow-none"
                    : "border-border bg-card text-foreground hover:bg-surface-subtle"
                )}
              >
                {Icon ? (
                  <Icon
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary-foreground" : tab.iconClass
                    )}
                    aria-hidden="true"
                  />
                ) : null}
                <span>
                  {tab.label} ({tab.count})
                </span>
              </button>
            )
          })}
        </div>

        {scoreSummaryLabel ? (
          <Badge variant="success" className="rounded-lg px-3 py-1.5 text-xs tabular-nums">
            {scoreSummaryLabel}
          </Badge>
        ) : null}
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          No questions match the selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Desktop Question Palette matching bottom-right UI reference */}
          <aside
            aria-label="Question Palette"
            className="hidden rounded-2xl border border-border bg-card p-4 lg:col-span-4 lg:block xl:col-span-3"
          >
            <h3 className="text-sm font-bold text-foreground">
              Question Palette
            </h3>

            <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground tabular-nums">
              <li className="flex items-center gap-2">
                <span
                  className="size-3 rounded-[4px] border border-success/40 bg-success-soft"
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground/90">
                  Correct ({counts.correct})
                </span>
              </li>
              <li className="flex items-center gap-2">
                <XIcon
                  className="size-3.5 text-error"
                  strokeWidth={2.8}
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground/90">
                  Incorrect ({counts.incorrect})
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span
                  className="size-3 rounded-[4px] border border-border bg-surface-subtle"
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground/90">
                  Unanswered ({counts.unanswered})
                </span>
              </li>
            </ul>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {filteredQuestions.map((question) => {
                const globalNum =
                  questions.findIndex((q) => q.id === question.id) + 1
                const outcome = outcomes.get(question.id) ?? "unanswered"
                const isCurrent = activeQuestion?.id === question.id
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => setSelectedQuestionId(question.id)}
                    aria-label={`Question ${globalNum}, ${outcome}`}
                    aria-current={isCurrent ? "step" : undefined}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isCurrent
                        ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary/25"
                        : outcome === "correct"
                          ? "border-success/35 bg-success-soft text-success-soft-foreground hover:border-success/60"
                          : outcome === "incorrect"
                            ? "border-error/35 bg-error-soft text-error-soft-foreground hover:border-error/60"
                            : "border-border bg-surface-subtle text-muted-foreground hover:border-primary/40"
                    )}
                  >
                    {globalNum}
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Mobile Vertical Question Rail matching phone mockup #3 */}
          <div className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-card p-2 lg:hidden">
            {filteredQuestions.map((question) => {
              const globalNum =
                questions.findIndex((q) => q.id === question.id) + 1
              const outcome = outcomes.get(question.id) ?? "unanswered"
              const isCurrent = activeQuestion?.id === question.id
              return (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => setSelectedQuestionId(question.id)}
                  className={cn(
                    "flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums",
                    isCurrent
                      ? "bg-primary-soft text-primary-soft-foreground"
                      : "bg-surface-subtle text-foreground"
                  )}
                >
                  <span>Q{globalNum}</span>
                  {outcome === "correct" ? (
                    <CheckIcon className="size-3.5 text-success" aria-hidden="true" />
                  ) : outcome === "incorrect" ? (
                    <XIcon className="size-3.5 text-error" aria-hidden="true" />
                  ) : (
                    <CircleIcon
                      className="size-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </div>

          {/* Right Question Review Card */}
          {activeQuestion ? (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:col-span-8 xl:col-span-9 dark:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={activeIndex === 0}
                    aria-label="Previous question"
                    className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-35"
                  >
                    <ChevronLeftIcon className="size-4" aria-hidden="true" />
                  </button>
                  <span className="text-sm font-bold text-foreground tabular-nums">
                    Question {activeGlobalIndex + 1} of {questions.length}
                  </span>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={activeIndex >= filteredQuestions.length - 1}
                    aria-label="Next question"
                    className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-35"
                  >
                    <ChevronRightIcon className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="rounded-md px-2.5 py-1 text-xs font-medium"
                  >
                    {getQuestionTypeLabel(activeQuestion.type)}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="rounded-md px-2.5 py-1 text-xs font-medium tabular-nums"
                  >
                    {formatMarksNumber(activeQuestion.marks)}{" "}
                    {activeQuestion.marks === 1 ? "Mark" : "Marks"}
                  </Badge>
                  <Badge
                    variant={
                      activeOutcome === "correct"
                        ? "success"
                        : activeOutcome === "incorrect"
                          ? "error"
                          : "secondary"
                    }
                    className="rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums"
                  >
                    {activeOutcome === "correct"
                      ? `+${formatMarksNumber(activeQuestion.marks)}`
                      : activeOutcome === "incorrect"
                        ? activeQuestion.negative_marks &&
                          activeQuestion.negative_marks > 0
                          ? `−${formatMarksNumber(activeQuestion.negative_marks)}`
                          : "0"
                        : "0"}{" "}
                    marks
                  </Badge>
                  {activeQuestion.answer?.marked_for_review ? (
                    <span
                      title="Marked for review"
                      className="inline-flex size-8 items-center justify-center rounded-lg bg-purple-soft text-purple-soft-foreground"
                    >
                      <BookmarkIcon
                        className="size-4 fill-current"
                        aria-hidden="true"
                      />
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="space-y-5 p-4 sm:p-6">
                <CompetitiveReviewStem question={activeQuestion} />
                <CompetitiveReviewOptions question={activeQuestion} />

                {activeQuestion.explanation ? (
                  <CompetitiveExplanation
                    explanation={activeQuestion.explanation}
                  />
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  )
}

export function CompetitiveReviewPageView({
  examId,
  attemptId,
}: {
  examId: string
  attemptId: string
}) {
  const { activeInstituteId, isTransitioning } = useActiveInstituteContext()
  const isValid = isValidUuid(examId) && isValidUuid(attemptId)

  if (!activeInstituteId || isTransitioning) {
    return <DashboardSectionSkeleton rows={5} />
  }

  if (!isValid) {
    return (
      <div className="space-y-4">
        <DashboardSectionError
          title="Invalid review link"
          message="The requested examination or attempt link is not valid."
          retryable={false}
        />
        <Link
          href="/exams/results"
          className={cn(buttonVariants({ variant: "outline" }), "self-start")}
        >
          Back to Results
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams/results" className="hover:text-foreground">
          Results
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/exams/results/${encodeURIComponent(examId)}`}
          className="hover:text-foreground"
        >
          Result Details
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Answer Review</span>
      </nav>

      <div className="flex items-center gap-2">
        <Link
          href={`/exams/results/${encodeURIComponent(examId)}`}
          aria-label="Back to result details"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeftIcon className="size-5" aria-hidden="true" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Answer Review
        </h1>
      </div>

      <CompetitiveReviewPanel
        key={`${activeInstituteId}:${examId}:${attemptId}`}
        instituteId={activeInstituteId}
        examId={examId}
        attemptId={attemptId}
      />
    </div>
  )
}

function CompetitiveReviewStem({
  question,
}: {
  question: CompetitiveReviewQuestion
}) {
  const { text, imageUrls } = React.useMemo(
    () => extractContentParts(question.content),
    [question.content]
  )
  return (
    <div className="space-y-3">
      <p className="text-base font-bold leading-relaxed text-foreground sm:text-lg whitespace-pre-wrap">
        {text || "Question content unavailable"}
      </p>
      {imageUrls.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {imageUrls.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="overflow-hidden rounded-xl border border-border bg-surface-subtle p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Question figure ${idx + 1}`}
                className="mx-auto max-h-72 w-auto rounded-lg object-contain"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function CompetitiveReviewOptions({
  question,
}: {
  question: CompetitiveReviewQuestion
}) {
  const isMulti = isMultipleChoiceQuestion(question.type)
  const selectedSet = new Set(question.answer?.selected_option_ids ?? [])
  const correctSet = new Set(question.correct_option_ids)

  return (
    <div className="space-y-2.5">
      {question.options.map((option, idx) => {
        const isSelected = selectedSet.has(option.id)
        const isCorrect = correctSet.has(option.id)
        const isWrongSelection = isSelected && !isCorrect
        const { text, imageUrls } = extractContentParts(option.content)
        const letter = getOptionLetter(idx)

        return (
          <div
            key={option.id}
            className={cn(
              "flex items-start justify-between gap-3 rounded-xl border px-4 py-3.5 text-sm",
              isCorrect
                ? "border-success/50 bg-success-soft/75 text-foreground"
                : isWrongSelection
                  ? "border-error/50 bg-error-soft/75 text-foreground"
                  : "border-border bg-card text-foreground/90"
            )}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2",
                  isMulti ? "rounded-md" : "rounded-full",
                  isCorrect
                    ? "border-success bg-success text-success-foreground"
                    : isWrongSelection
                      ? "border-error bg-error text-error-foreground"
                      : "border-muted-foreground/40 bg-card"
                )}
                aria-hidden="true"
              >
                {isCorrect ? (
                  isMulti ? (
                    <CheckIcon className="size-3.5" strokeWidth={3} />
                  ) : (
                    <span className="size-2 rounded-full bg-white" />
                  )
                ) : isWrongSelection ? (
                  <XIcon className="size-3" strokeWidth={3} />
                ) : null}
              </span>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start gap-2.5 leading-relaxed">
                  <span className="shrink-0 font-bold text-muted-foreground">
                    {letter}
                  </span>
                  <span className="font-medium whitespace-pre-wrap">
                    {text || `Option ${letter}`}
                  </span>
                </div>
                {imageUrls.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pl-5">
                    {imageUrls.map((url, imageIdx) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={`${url}-${imageIdx}`}
                        src={url}
                        alt={`Option ${letter} image ${imageIdx + 1}`}
                        className="max-h-40 rounded-lg border border-border object-contain"
                        loading="lazy"
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              {isCorrect ? (
                <>
                  <span className="hidden text-[11px] font-semibold text-success-soft-foreground sm:inline">
                    {isSelected ? "Your answer" : "Correct"}
                  </span>
                  <CheckIcon
                    className="size-4.5 text-success-soft-foreground"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </>
              ) : isWrongSelection ? (
                <>
                  <span className="hidden text-[11px] font-semibold text-error-soft-foreground sm:inline">
                    Your answer
                  </span>
                  <XIcon
                    className="size-4.5 text-error-soft-foreground"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function CompetitiveExplanation({
  explanation,
}: {
  explanation: Record<string, unknown>
}) {
  const text = extractExplanationText(explanation)
  if (!text) return null
  return (
    <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary-soft/65 px-4 py-3.5 text-sm">
      <InfoIcon
        className="mt-0.5 size-4.5 shrink-0 text-primary"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <p className="font-bold text-primary-soft-foreground">Explanation</p>
        <p className="leading-relaxed text-foreground/90 whitespace-pre-wrap">
          {text}
        </p>
      </div>
    </div>
  )
}
