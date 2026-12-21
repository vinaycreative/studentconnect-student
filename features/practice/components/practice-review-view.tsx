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
import { usePracticeReviewQuery } from "@/features/practice/hooks/use-practice-data"
import type {
  PracticeReviewFilter,
  PracticeReviewQuestion,
} from "@/features/practice/types"
import {
  extractExplanationText,
  mapPracticeError,
} from "@/features/practice/utils"
import { cn } from "@/lib/utils"

function getQuestionOutcome(
  question: PracticeReviewQuestion
): "correct" | "incorrect" | "unanswered" {
  const status = question.answer?.evaluation_status
  if (status === "correct" || status === "incorrect" || status === "unanswered") {
    return status
  }
  const selected = question.answer?.selected_option_ids ?? []
  if (selected.length === 0) {
    return "unanswered"
  }
  const correctSet = new Set(question.correct_option_ids)
  if (
    selected.length === correctSet.size &&
    selected.every((id) => correctSet.has(id))
  ) {
    return "correct"
  }
  return "incorrect"
}

export function PracticeReviewView({
  testId,
  attemptId,
}: {
  testId: string
  attemptId: string
}) {
  const { activeInstituteId, isTransitioning } = useActiveInstituteContext()
  const isValid = isValidUuid(testId) && isValidUuid(attemptId)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <PracticeReviewContent
      key={`${activeInstituteId}:${testId}:${attemptId}`}
      instituteId={activeInstituteId}
      testId={testId}
      attemptId={attemptId}
      isValid={isValid}
      isTransitioning={isTransitioning}
    />
  )
}

function PracticeReviewContent({
  instituteId,
  testId,
  attemptId,
  isValid,
  isTransitioning,
}: {
  instituteId: string
  testId: string
  attemptId: string
  isValid: boolean
  isTransitioning: boolean
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning && isValid
  const reviewQuery = usePracticeReviewQuery(
    instituteId,
    testId,
    attemptId,
    canQuery
  )

  const [filter, setFilter] = React.useState<PracticeReviewFilter>("all")
  const [selectedQuestionId, setSelectedQuestionId] = React.useState<
    string | null
  >(null)

  const questions = React.useMemo(
    () => reviewQuery.data?.questions ?? [],
    [reviewQuery.data?.questions]
  )

  const outcomesByQuestionId = React.useMemo(() => {
    const map = new Map<string, "correct" | "incorrect" | "unanswered">()
    for (const q of questions) {
      map.set(q.question_id, getQuestionOutcome(q))
    }
    return map
  }, [questions])

  const counts = React.useMemo(() => {
    let correct = 0
    let incorrect = 0
    let unanswered = 0
    for (const outcome of outcomesByQuestionId.values()) {
      if (outcome === "correct") correct += 1
      else if (outcome === "incorrect") incorrect += 1
      else unanswered += 1
    }
    return { all: questions.length, correct, incorrect, unanswered }
  }, [questions.length, outcomesByQuestionId])

  const filteredQuestions = React.useMemo(() => {
    if (filter === "all") {
      return questions
    }
    return questions.filter(
      (q) => outcomesByQuestionId.get(q.question_id) === filter
    )
  }, [questions, filter, outcomesByQuestionId])

  const activeIndex = React.useMemo(() => {
    if (filteredQuestions.length === 0) {
      return 0
    }
    if (!selectedQuestionId) {
      return 0
    }
    const found = filteredQuestions.findIndex(
      (q) => q.question_id === selectedQuestionId
    )
    return found >= 0 ? found : 0
  }, [filteredQuestions, selectedQuestionId])

  const activeQuestion = filteredQuestions[activeIndex] ?? null

  if (!isValid) {
    return (
      <div className="space-y-4">
        <DashboardSectionError
          title="Invalid review link"
          message="The requested practice review identifier is not valid."
          retryable={false}
        />
        <Link
          href="/exams/practice"
          className={cn(buttonVariants({ variant: "outline" }), "self-start")}
        >
          Back to Practice Tests
        </Link>
      </div>
    )
  }

  if (reviewQuery.isLoading) {
    return <DashboardSectionSkeleton rows={5} />
  }

  if (reviewQuery.isError || !reviewQuery.data) {
    const mapped = mapPracticeError(reviewQuery.error)
    return (
      <div className="space-y-4">
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void reviewQuery.refetch()}
        />
        <Link
          href={`/exams/practice/${encodeURIComponent(testId)}`}
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Practice Test</span>
        </Link>
      </div>
    )
  }

  const { exam } = reviewQuery.data
  const detailHref = `/exams/practice/${encodeURIComponent(testId)}`

  const goPrev = () => {
    const prev = filteredQuestions[activeIndex - 1]
    if (prev) setSelectedQuestionId(prev.question_id)
  }
  const goNext = () => {
    const next = filteredQuestions[activeIndex + 1]
    if (next) setSelectedQuestionId(next.question_id)
  }

  const activeGlobalIndex = activeQuestion
    ? questions.findIndex((q) => q.question_id === activeQuestion.question_id)
    : 0
  const activeOutcome = activeQuestion
    ? outcomesByQuestionId.get(activeQuestion.question_id) ?? "unanswered"
    : "unanswered"

  const filterTabs: ReadonlyArray<{
    id: PracticeReviewFilter
    label: string
    count: number
    icon?: React.ComponentType<{ className?: string }>
    iconClass?: string
  }> = [
    { id: "all", label: "All Questions", count: counts.all },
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
    <div className="space-y-4 sm:space-y-5">
      {/* Breadcrumb matching bottom-right reference */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams/practice" className="hover:text-foreground">
          Practice Tests
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={detailHref} className="truncate hover:text-foreground">
          {exam.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Answer Review</span>
      </nav>

      {/* Heading */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={detailHref}
            aria-label="Back to practice test details"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Answer Review
          </h1>
        </div>
      </div>

      {/* Filter Pill Tabs matching bottom-right reference */}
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
                "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px]",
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

      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          No questions match the selected filter.
        </div>
      ) : (
        /* Split Review Layout matching bottom-right reference */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Left Compact Question Rail */}
          <aside
            aria-label="Reviewed questions"
            className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-card p-2 lg:col-span-3 lg:max-h-[70dvh] lg:flex-col lg:gap-1 lg:overflow-y-auto"
          >
            {filteredQuestions.map((question) => {
              const globalNum =
                questions.findIndex(
                  (q) => q.question_id === question.question_id
                ) + 1
              const outcome =
                outcomesByQuestionId.get(question.question_id) ?? "unanswered"
              const isSelected =
                activeQuestion?.question_id === question.question_id

              return (
                <button
                  key={question.question_id}
                  type="button"
                  onClick={() => setSelectedQuestionId(question.question_id)}
                  className={cn(
                    "flex min-h-10 shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full",
                    isSelected
                      ? "bg-primary-soft text-primary-soft-foreground"
                      : "text-foreground hover:bg-surface-subtle"
                  )}
                >
                  <span>Q{globalNum}</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px]",
                      outcome === "correct"
                        ? "text-success-soft-foreground"
                        : outcome === "incorrect"
                          ? "text-error-soft-foreground"
                          : "text-muted-foreground"
                    )}
                  >
                    {outcome === "correct" ? (
                      <>
                        <CheckIcon className="size-3.5" aria-hidden="true" />
                        <span>Correct</span>
                      </>
                    ) : outcome === "incorrect" ? (
                      <>
                        <XIcon className="size-3.5" aria-hidden="true" />
                        <span>Incorrect</span>
                      </>
                    ) : (
                      <>
                        <CircleIcon className="size-3" aria-hidden="true" />
                        <span>Unanswered</span>
                      </>
                    )}
                  </span>
                </button>
              )
            })}
          </aside>

          {/* Right Question Review Card */}
          {activeQuestion ? (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:col-span-9 dark:shadow-none">
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={activeIndex === 0}
                    aria-label="Previous reviewed question"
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
                    aria-label="Next reviewed question"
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
                    {getQuestionTypeLabel(activeQuestion.question_type)}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="rounded-md px-2.5 py-1 text-xs font-medium tabular-nums"
                  >
                    {formatMarksNumber(activeQuestion.marks)}{" "}
                    {activeQuestion.marks === 1 ? "Mark" : "Marks"}
                  </Badge>
                  {activeQuestion.answer?.awarded_marks !== null &&
                  activeQuestion.answer?.awarded_marks !== undefined ? (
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
                      {activeQuestion.answer.awarded_marks > 0
                        ? `+${formatMarksNumber(activeQuestion.answer.awarded_marks)}`
                        : formatMarksNumber(activeQuestion.answer.awarded_marks)}{" "}
                      awarded
                    </Badge>
                  ) : null}
                  {activeQuestion.answer?.marked_for_review ? (
                    <span
                      title="Marked for review during attempt"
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

              {/* Body */}
              <div className="space-y-5 p-4 sm:p-6">
                <ReviewQuestionStem question={activeQuestion} />

                <ReviewOptionsList question={activeQuestion} />

                <ReviewExplanationBox explanation={activeQuestion.explanation} />
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  )
}

function ReviewQuestionStem({ question }: { question: PracticeReviewQuestion }) {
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

function ReviewOptionsList({ question }: { question: PracticeReviewQuestion }) {
  const isMulti = isMultipleChoiceQuestion(question.question_type)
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
              {/* Radio / Checkbox indicator */}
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

            {/* Right status mark matching reference screenshot */}
            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              {isCorrect ? (
                <>
                  {isSelected ? (
                    <span className="hidden text-[11px] font-semibold text-success-soft-foreground sm:inline">
                      Your answer
                    </span>
                  ) : (
                    <span className="hidden text-[11px] font-semibold text-success-soft-foreground sm:inline">
                      Correct
                    </span>
                  )}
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

function ReviewExplanationBox({
  explanation,
}: {
  explanation: Record<string, unknown> | null
}) {
  const text = extractExplanationText(explanation)
  if (!text) {
    return null
  }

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
