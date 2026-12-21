"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  BookmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  InfoIcon,
  LayoutGridIcon,
  Loader2Icon,
  MoreVerticalIcon,
  SendIcon,
  WifiOffIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatTimerClock,
  getQuestionTypeLabel,
  getTimerUrgency,
  isAttemptFinalized,
  isValidUuid,
} from "@/features/exams/attempt-utils"
import {
  AnswerSaveStatusBanner,
  QuestionOptionsList,
  QuestionStem,
} from "@/features/exams/components/exam-attempt-workspace"
import { ExamBrandWordmark } from "@/features/exams/components/exam-start-dialog"
import { ExamSubmitDialog } from "@/features/exams/components/exam-submit-dialog"
import {
  MobileQuestionPaletteDrawer,
  QuestionPalettePanel,
} from "@/features/exams/components/question-palette"
import {
  useExamAttemptController,
  type AttemptControllerAdapter,
} from "@/features/exams/hooks/use-exam-attempt"
import type { CompetitiveAttemptPayload } from "@/features/exams/types"
import { formatMarksNumber } from "@/features/exams/utils"
import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  savePracticeAttemptAnswer,
  submitPracticeAttempt,
} from "@/features/practice/api"
import { PracticeCompletionView } from "@/features/practice/components/practice-completion-view"
import {
  usePracticeAttemptQuery,
  usePracticeTests,
} from "@/features/practice/hooks/use-practice-data"
import { practiceQueryKeys } from "@/features/practice/query-keys"
import { mapPracticeError } from "@/features/practice/utils"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"

export function PracticeAttemptWorkspace({
  testId,
  attemptId,
}: {
  testId: string
  attemptId: string
}) {
  const { activeInstituteId, isTransitioning } = useActiveInstituteContext()
  const isValid = isValidUuid(testId) && isValidUuid(attemptId)

  if (!activeInstituteId || isTransitioning) {
    return (
      <div
        className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-sm text-muted-foreground"
        role="status"
      >
        <Loader2Icon
          className="size-5 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>Preparing practice workspace...</span>
      </div>
    )
  }

  if (!isValid) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10">
        <DashboardSectionError
          title="Invalid practice attempt link"
          message="The requested practice test or attempt identifier is not valid."
          retryable={false}
        />
        <Link
          href="/exams/practice"
          className={cn(buttonVariants({ variant: "outline" }), "self-start")}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Practice Tests</span>
        </Link>
      </div>
    )
  }

  return (
    <PracticeAttemptRunner
      key={`${activeInstituteId}:${testId}:${attemptId}`}
      instituteId={activeInstituteId}
      testId={testId}
      attemptId={attemptId}
    />
  )
}

function PracticeAttemptRunner({
  instituteId,
  testId,
  attemptId,
}: {
  instituteId: string
  testId: string
  attemptId: string
}) {
  const attemptQuery = usePracticeAttemptQuery(
    instituteId,
    testId,
    attemptId,
    true
  )
  const testsQuery = usePracticeTests(
    instituteId,
    { limit: 100, offset: 0 },
    true
  )

  const onSyncAuthoritative = React.useCallback(async () => {
    const result = await attemptQuery.refetch()
    return result.data
  }, [attemptQuery])

  if (attemptQuery.isLoading) {
    return (
      <div
        className="flex min-h-dvh flex-col bg-background"
        role="status"
        aria-label="Loading practice attempt"
      >
        <div className="h-16 bg-exam-header" />
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-5 px-4 py-6 lg:grid-cols-12 lg:px-6">
          <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-8 xl:col-span-9">
            <DashboardSectionSkeleton rows={5} />
          </div>
          <div className="hidden rounded-2xl border border-border bg-card p-5 lg:col-span-4 lg:block xl:col-span-3">
            <DashboardSectionSkeleton rows={4} />
          </div>
        </div>
      </div>
    )
  }

  if (attemptQuery.isError || !attemptQuery.data) {
    const mapped = mapPracticeError(attemptQuery.error)
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10">
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void attemptQuery.refetch()}
          isRetrying={attemptQuery.isFetching}
        />
        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`/exams/practice/${encodeURIComponent(testId)}`}
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            <span>Practice Test Details</span>
          </Link>
          <Link
            href="/exams/practice"
            className={buttonVariants({ variant: "default" })}
          >
            Practice Tests
          </Link>
        </div>
      </div>
    )
  }

  const payload = attemptQuery.data

  if (isAttemptFinalized(payload.attempt)) {
    return (
      <PracticeCompletionView
        instituteId={instituteId}
        testId={testId}
        payload={payload}
      />
    )
  }

  const testMeta = testsQuery.data?.practiceTests.find((t) => t.id === testId)
  const isUntimed =
    !payload.attempt.deadline_at ||
    (testMeta ? testMeta.duration_minutes === null : false)
  const subtitle = testMeta
    ? `Practice Test • ${testMeta.total_questions} Questions • ${formatMarksNumber(testMeta.maximum_marks)} Marks`
    : `Practice Test • ${payload.questions.length} Questions`

  return (
    <LivePracticeWorkspace
      instituteId={instituteId}
      testId={testId}
      attemptId={attemptId}
      payload={payload}
      subtitle={subtitle}
      isUntimed={isUntimed && !payload.attempt.deadline_at}
      onSyncAuthoritative={onSyncAuthoritative}
    />
  )
}

function LivePracticeWorkspace({
  instituteId,
  testId,
  attemptId,
  payload,
  subtitle,
  isUntimed,
  onSyncAuthoritative,
}: {
  instituteId: string
  testId: string
  attemptId: string
  payload: CompetitiveAttemptPayload
  subtitle: string
  isUntimed: boolean
  onSyncAuthoritative: () => Promise<CompetitiveAttemptPayload | undefined>
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()
  const [submitDialogOpen, setSubmitDialogOpen] = React.useState(false)
  const [mobilePaletteOpen, setMobilePaletteOpen] = React.useState(false)

  const attemptQueryKey = React.useMemo(
    () => practiceQueryKeys.attempt(authId, instituteId, testId, attemptId),
    [authId, instituteId, testId, attemptId]
  )

  const adapter = React.useMemo<AttemptControllerAdapter>(
    () => ({
      attemptQueryKey,
      channelName: "studentconnect-practice-attempt-sync",
      isUntimed,
      mapError: mapPracticeError,
      saveAnswer: (questionId, input) =>
        savePracticeAttemptAnswer(
          instituteId,
          testId,
          attemptId,
          questionId,
          input
        ),
      submitAttempt: () =>
        submitPracticeAttempt(instituteId, testId, attemptId),
      onAfterSubmit: () => {
        void queryClient.invalidateQueries({
          queryKey: practiceQueryKeys.progress(authId, instituteId),
        })
        void queryClient.invalidateQueries({
          queryKey: practiceQueryKeys.history(authId, instituteId, testId),
        })
        void queryClient.invalidateQueries({
          queryKey: practiceQueryKeys.root(authId, instituteId),
          predicate: (query) =>
            Array.isArray(query.queryKey) && query.queryKey[5] === "list",
        })
      },
    }),
    [attemptQueryKey, isUntimed, instituteId, testId, attemptId, authId, queryClient]
  )

  const controller = useExamAttemptController({
    instituteId,
    examId: testId,
    attemptId,
    payload,
    onSyncAuthoritative,
    adapter,
  })

  const {
    questions,
    currentIndex,
    currentQuestion,
    isLocked,
    isOnline,
    isSubmitting,
    isReconcilingExpiry,
    submitError,
    setSubmitError,
    bannerMessage,
    remainingSeconds,
    nowMs,
    summary,
    getQuestionState,
    selectOption,
    clearAnswer,
    toggleMarkForReview,
    retryQuestionSave,
    retryFailedSaves,
    submitAttempt,
    goToQuestion,
    goToPrevious,
    goToNext,
  } = controller

  const timerUrgency = isUntimed ? "normal" : getTimerUrgency(remainingSeconds)
  const formattedClock = formatTimerClock(remainingSeconds)
  const isFirstQuestion = currentIndex === 0
  const isLastQuestion = currentIndex >= questions.length - 1

  const openSubmitDialog = () => {
    setSubmitError(null)
    setSubmitDialogOpen(true)
  }

  const handleConfirmSubmit = async () => {
    const ok = await submitAttempt()
    if (ok) {
      setSubmitDialogOpen(false)
    }
    return ok
  }

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (submitDialogOpen || mobilePaletteOpen) {
        return
      }
      if (event.altKey && event.key === "ArrowLeft") {
        event.preventDefault()
        goToPrevious()
      } else if (event.altKey && event.key === "ArrowRight") {
        event.preventDefault()
        goToNext()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [submitDialogOpen, mobilePaletteOpen, goToPrevious, goToNext])

  const currentQuestionState = currentQuestion
    ? getQuestionState(currentQuestion)
    : null

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {/* Desktop Dedicated Practice Header matching bottom-left reference */}
      <header className="sticky top-0 z-30 hidden border-b border-exam-header-border bg-exam-header text-exam-header-foreground lg:block">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-6">
          <div className="flex min-w-0 items-center gap-4">
            <ExamBrandWordmark inverted />
            <span
              className="h-7 w-px shrink-0 bg-exam-header-border"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold leading-tight tracking-tight text-exam-header-foreground">
                {payload.exam.name}
              </h1>
              <p className="truncate text-xs text-exam-header-muted">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isUntimed ? (
              <div className="flex items-center gap-2 rounded-xl border border-exam-header-border bg-white/10 px-3.5 py-2 text-xs font-semibold text-white">
                <ClockIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>Untimed Practice</span>
              </div>
            ) : (
              <div
                role="timer"
                aria-live="off"
                aria-label={`Remaining time ${formattedClock}`}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-3.5 py-1.5 transition-colors",
                  timerUrgency === "critical" || timerUrgency === "expired"
                    ? "border-error/60 bg-error/30 text-white"
                    : timerUrgency === "warning"
                      ? "border-warning/55 bg-warning/25 text-white"
                      : "border-error/40 bg-error/20 text-white"
                )}
              >
                <ClockIcon
                  className={cn(
                    "size-5 shrink-0",
                    timerUrgency === "critical" && "animate-pulse"
                  )}
                  aria-hidden="true"
                />
                <div className="leading-none">
                  <p className="text-[10px] font-medium tracking-wide text-white/80">
                    Remaining Time
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums">
                    {formattedClock}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={openSubmitDialog}
              disabled={isSubmitting || isReconcilingExpiry}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-primary transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
            >
              <SendIcon className="size-4" aria-hidden="true" />
              <span>Submit Test</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 bg-card lg:hidden">
        <div className="flex h-14 items-center justify-between gap-2 border-b border-border px-3">
          <button
            type="button"
            onClick={() =>
              router.push(`/exams/practice/${encodeURIComponent(testId)}`)
            }
            aria-label="Back to practice test details"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </button>

          <h1 className="min-w-0 flex-1 truncate text-center text-sm font-bold tracking-tight text-foreground">
            {payload.exam.name}
          </h1>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Practice options"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MoreVerticalIcon className="size-5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => setMobilePaletteOpen(true)}>
                <LayoutGridIcon className="size-4" aria-hidden="true" />
                <span>Question Palette</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={openSubmitDialog}>
                <SendIcon className="size-4" aria-hidden="true" />
                <span>Submit Test</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() =>
                  router.push(`/exams/practice/${encodeURIComponent(testId)}`)
                }
              >
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
                <span>Test Details</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Timer / Untimed Strip */}
        {isUntimed ? (
          <div className="flex items-center justify-center gap-2 border-b border-border bg-surface-subtle px-4 py-1.5 text-xs font-semibold text-muted-foreground">
            <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Untimed Practice</span>
          </div>
        ) : (
          <div
            role="timer"
            aria-live="off"
            aria-label={`Remaining time ${formattedClock}`}
            className={cn(
              "flex items-center justify-center gap-2 border-b px-4 py-2 text-sm font-bold tabular-nums",
              timerUrgency === "critical" || timerUrgency === "expired"
                ? "border-error/30 bg-error-soft text-error-soft-foreground"
                : timerUrgency === "warning"
                  ? "border-warning/30 bg-warning-soft text-warning-soft-foreground"
                  : "border-error/20 bg-error-soft/75 text-error-soft-foreground"
            )}
          >
            <ClockIcon
              className={cn(
                "size-4 shrink-0",
                timerUrgency === "critical" && "animate-pulse"
              )}
              aria-hidden="true"
            />
            <span className="font-mono">{formattedClock}</span>
          </div>
        )}
      </header>

      {/* Banners */}
      {isReconcilingExpiry ||
      !isOnline ||
      bannerMessage ||
      (!isUntimed &&
        (timerUrgency === "warning" || timerUrgency === "critical")) ? (
        <div className="mx-auto w-full max-w-[1360px] space-y-2 px-4 pt-3 lg:px-6">
          {isReconcilingExpiry ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-warning/35 bg-warning-soft px-4 py-2.5 text-sm font-medium text-warning-soft-foreground"
            >
              <Loader2Icon
                className="size-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
              <span>Time expired. Finalizing your practice attempt...</span>
            </div>
          ) : null}

          {!isOnline ? (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-error/30 bg-error-soft px-4 py-2.5 text-xs font-medium text-error-soft-foreground sm:text-sm"
            >
              <WifiOffIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>
                You are offline. Unsaved choices stay on this screen and will
                retry once reconnected.
              </span>
            </div>
          ) : bannerMessage ? (
            <div
              role={bannerMessage.tone === "error" ? "alert" : "status"}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-medium sm:text-sm",
                bannerMessage.tone === "error"
                  ? "border-error/30 bg-error-soft text-error-soft-foreground"
                  : bannerMessage.tone === "warning"
                    ? "border-warning/30 bg-warning-soft text-warning-soft-foreground"
                    : "border-info/30 bg-info-soft text-info-soft-foreground"
              )}
            >
              <InfoIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>{bannerMessage.text}</span>
            </div>
          ) : timerUrgency === "critical" ? (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-error/30 bg-error-soft px-4 py-2.5 text-xs font-semibold text-error-soft-foreground sm:text-sm"
            >
              <AlertTriangleIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>Less than 1 minute remaining!</span>
            </div>
          ) : timerUrgency === "warning" ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-warning/30 bg-warning-soft px-4 py-2.5 text-xs font-medium text-warning-soft-foreground sm:text-sm"
            >
              <ClockIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>Less than 5 minutes remaining.</span>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main Split Workspace reusing SP-12 Question & Palette components */}
      <main className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 gap-5 px-4 pt-4 pb-24 lg:grid-cols-12 lg:items-start lg:px-6 lg:py-6">
        <section
          aria-label="Current Question"
          className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:col-span-8 xl:col-span-9 dark:shadow-none"
        >
          {currentQuestion && currentQuestionState ? (
            <>
              <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
                <div className="flex items-center justify-between gap-2 sm:justify-start">
                  <button
                    type="button"
                    onClick={goToPrevious}
                    disabled={isFirstQuestion}
                    aria-label="Previous question"
                    className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
                  >
                    <ChevronLeftIcon className="size-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobilePaletteOpen(true)}
                    className="text-sm font-bold text-foreground tabular-nums lg:pointer-events-none"
                  >
                    Question {currentIndex + 1} of {questions.length}
                  </button>

                  <button
                    type="button"
                    onClick={goToNext}
                    disabled={isLastQuestion}
                    aria-label="Next question"
                    className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
                  >
                    <ChevronRightIcon className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="rounded-md px-2.5 py-1 text-xs font-medium"
                    >
                      {getQuestionTypeLabel(currentQuestion.type)}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="rounded-md px-2.5 py-1 text-xs font-medium tabular-nums"
                    >
                      {formatMarksNumber(currentQuestion.marks)}{" "}
                      {currentQuestion.marks === 1 ? "Mark" : "Marks"}
                    </Badge>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleMarkForReview(currentQuestion)}
                    disabled={isLocked}
                    aria-pressed={currentQuestionState.markedForReview}
                    aria-label={
                      currentQuestionState.markedForReview
                        ? "Remove mark for review"
                        : "Mark question for review"
                    }
                    className={cn(
                      "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      currentQuestionState.markedForReview
                        ? "border-purple-soft-foreground/30 bg-purple-soft text-purple-soft-foreground"
                        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <BookmarkIcon
                      className={cn(
                        "size-4.5",
                        currentQuestionState.markedForReview && "fill-current"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
                <QuestionStem question={currentQuestion} />

                <QuestionOptionsList
                  question={currentQuestion}
                  selectedOptionIds={currentQuestionState.selectedOptionIds}
                  disabled={isLocked}
                  onSelectOption={(optionId) =>
                    selectOption(currentQuestion, optionId)
                  }
                />

                <AnswerSaveStatusBanner
                  saveState={currentQuestionState.saveState}
                  isAnswered={currentQuestionState.isAnswered}
                  nowMs={nowMs}
                  disabled={isLocked}
                  onRetry={() => retryQuestionSave(currentQuestion.id)}
                />

                <div className="flex items-center justify-between pt-1 lg:hidden">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      isLocked ||
                      currentQuestionState.selectedOptionIds.length === 0
                    }
                    onClick={() => clearAnswer(currentQuestion)}
                    className="h-9"
                  >
                    Clear Answer
                  </Button>
                  <button
                    type="button"
                    onClick={() => setMobilePaletteOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-primary hover:bg-primary-soft"
                  >
                    <LayoutGridIcon className="size-3.5" aria-hidden="true" />
                    <span>
                      {summary.answered}/{summary.total} answered
                    </span>
                  </button>
                </div>
              </div>

              <div className="hidden items-center justify-between gap-3 border-t border-border bg-card px-6 py-4 lg:flex">
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    isLocked ||
                    currentQuestionState.selectedOptionIds.length === 0
                  }
                  onClick={() => clearAnswer(currentQuestion)}
                >
                  Clear Answer
                </Button>

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isFirstQuestion}
                    onClick={goToPrevious}
                  >
                    <ChevronLeftIcon className="size-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>

                  {isLastQuestion ? (
                    <Button
                      type="button"
                      onClick={openSubmitDialog}
                      disabled={isSubmitting || isReconcilingExpiry}
                    >
                      <SendIcon className="size-4" aria-hidden="true" />
                      <span>Submit Test</span>
                    </Button>
                  ) : (
                    <Button type="button" onClick={goToNext}>
                      <span>Next</span>
                      <ChevronRightIcon className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-muted-foreground">
              <AlertCircleIcon className="size-6" aria-hidden="true" />
              <p>No questions were found for this practice attempt.</p>
            </div>
          )}
        </section>

        <div className="hidden lg:sticky lg:top-22 lg:col-span-4 lg:block xl:col-span-3">
          <QuestionPalettePanel
            questions={questions}
            currentIndex={currentIndex}
            summary={summary}
            getQuestionState={getQuestionState}
            onSelectQuestion={goToQuestion}
            onReviewSubmit={openSubmitDialog}
            disabled={isSubmitting || isReconcilingExpiry}
          />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={isFirstQuestion}
            onClick={goToPrevious}
            className="h-11 flex-1"
          >
            <ChevronLeftIcon className="size-4" aria-hidden="true" />
            <span>Prev</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobilePaletteOpen(true)}
            aria-label="Open Question Palette"
            className="size-11 shrink-0"
          >
            <LayoutGridIcon className="size-5" aria-hidden="true" />
          </Button>

          {isLastQuestion ? (
            <Button
              type="button"
              onClick={openSubmitDialog}
              disabled={isSubmitting || isReconcilingExpiry}
              className="h-11 flex-1"
            >
              <SendIcon className="size-4" aria-hidden="true" />
              <span>Submit</span>
            </Button>
          ) : (
            <Button type="button" onClick={goToNext} className="h-11 flex-1">
              <span>Next</span>
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <MobileQuestionPaletteDrawer
        open={mobilePaletteOpen}
        onClose={() => setMobilePaletteOpen(false)}
        questions={questions}
        currentIndex={currentIndex}
        summary={summary}
        getQuestionState={getQuestionState}
        onSelectQuestion={goToQuestion}
        onReviewSubmit={openSubmitDialog}
        disabled={isSubmitting || isReconcilingExpiry}
      />

      <ExamSubmitDialog
        open={submitDialogOpen}
        onOpenChange={setSubmitDialogOpen}
        examName={payload.exam.name}
        remainingSeconds={remainingSeconds}
        isUntimed={isUntimed}
        title="Review & Submit Practice Test"
        submitLabel="Submit Test"
        backLabel="Back to Practice"
        summary={summary}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onRetryFailedSaves={retryFailedSaves}
        onConfirmSubmit={handleConfirmSubmit}
      />
    </div>
  )
}
