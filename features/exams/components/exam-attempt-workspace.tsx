"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  BookmarkIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  InfoIcon,
  LayoutGridIcon,
  Loader2Icon,
  LogOutIcon,
  MoreVerticalIcon,
  RefreshCwIcon,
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
  extractContentParts,
  formatRelativeSavedTime,
  formatTimerClock,
  getOptionLetter,
  getQuestionTypeLabel,
  getTimerUrgency,
  isAttemptFinalized,
  isMultipleChoiceQuestion,
  isValidUuid,
  mapAttemptError,
} from "@/features/exams/attempt-utils"
import { ExamCompletionView } from "@/features/exams/components/exam-completion-view"
import {
  ExamBrandWordmark,
  ExamStartDialog,
} from "@/features/exams/components/exam-start-dialog"
import { ExamSubmitDialog } from "@/features/exams/components/exam-submit-dialog"
import {
  MobileQuestionPaletteDrawer,
  QuestionPalettePanel,
} from "@/features/exams/components/question-palette"
import {
  useCompetitiveAttemptQuery,
  useExamAttemptController,
} from "@/features/exams/hooks/use-exam-attempt"
import { useStudentExamDetail } from "@/features/exams/hooks/use-exams-data"
import type {
  CompetitiveAttemptPayload,
  CompetitiveAttemptQuestion,
  QuestionSaveState,
} from "@/features/exams/types"
import {
  formatCourseSubjectLine,
  formatMarksNumber,
  mapExamError,
  resolveSafeTimeZone,
} from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

export function ExamAttemptWorkspace({ examId }: { examId: string }) {
  const searchParams = useSearchParams()
  const attemptIdParam = searchParams.get("attemptId")
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const isValidExamId = isValidUuid(examId)
  const hasAttemptId = Boolean(attemptIdParam)
  const isValidAttemptId = !hasAttemptId || isValidUuid(attemptIdParam)
  const timeZone = resolveSafeTimeZone(institute?.timezone)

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
        <span>Preparing examination workspace...</span>
      </div>
    )
  }

  if (!isValidExamId || !isValidAttemptId) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10">
        <DashboardSectionError
          title="Invalid examination link"
          message="The requested examination or attempt link is not valid."
          retryable={false}
        />
        <Link
          href="/exams"
          className={cn(buttonVariants({ variant: "outline" }), "self-start")}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Examinations</span>
        </Link>
      </div>
    )
  }

  if (!attemptIdParam) {
    return (
      <AttemptStartGate
        key={`${activeInstituteId}:${examId}:start`}
        instituteId={activeInstituteId}
        examId={examId}
      />
    )
  }

  return (
    <ActiveAttemptRunner
      key={`${activeInstituteId}:${examId}:${attemptIdParam}`}
      instituteId={activeInstituteId}
      examId={examId}
      attemptId={attemptIdParam}
      timeZone={timeZone}
    />
  )
}

/**
 * Rendered when a student lands directly on `/exams/[examId]/attempt` without
 * an `attemptId` query parameter. Never auto-creates an attempt without explicit
 * confirmation.
 */
function AttemptStartGate({
  instituteId,
  examId,
}: {
  instituteId: string
  examId: string
}) {
  const detailQuery = useStudentExamDetail(instituteId, examId, true)

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-4 py-8">
        <DashboardSectionSkeleton rows={5} />
      </div>
    )
  }

  if (detailQuery.isError || !detailQuery.data) {
    const mapped = mapExamError(detailQuery.error)
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10">
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void detailQuery.refetch()}
          isRetrying={detailQuery.isFetching}
        />
        <Link
          href="/exams"
          className={cn(buttonVariants({ variant: "outline" }), "self-start")}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Examinations</span>
        </Link>
      </div>
    )
  }

  const exam = detailQuery.data
  const instructionLines = collectBasicInstructions(exam.submission_requirements)

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-8">
      <ExamStartDialog
        open
        inline
        onOpenChange={() => {}}
        instituteId={instituteId}
        exam={exam}
        instructionLines={instructionLines}
        onRefreshExam={() => void detailQuery.refetch()}
      />
    </div>
  )
}

function ActiveAttemptRunner({
  instituteId,
  examId,
  attemptId,
  timeZone,
}: {
  instituteId: string
  examId: string
  attemptId: string
  timeZone: string
}) {
  const attemptQuery = useCompetitiveAttemptQuery(
    instituteId,
    examId,
    attemptId,
    true
  )
  // Lightweight exam metadata for course/subject subtitle in desktop header
  const examDetailQuery = useStudentExamDetail(instituteId, examId, true)

  const onSyncAuthoritative = React.useCallback(async () => {
    const result = await attemptQuery.refetch()
    return result.data
  }, [attemptQuery])

  if (attemptQuery.isLoading) {
    return (
      <div
        className="flex min-h-dvh flex-col bg-background"
        role="status"
        aria-label="Loading examination attempt"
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
    const mapped = mapAttemptError(attemptQuery.error)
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
            href={`/exams/${encodeURIComponent(examId)}`}
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            <span>View Exam Details</span>
          </Link>
          <Link href="/exams" className={buttonVariants({ variant: "default" })}>
            Back to Examinations
          </Link>
        </div>
      </div>
    )
  }

  const payload = attemptQuery.data

  if (isAttemptFinalized(payload.attempt)) {
    return <ExamCompletionView payload={payload} timeZone={timeZone} />
  }

  const subtitle = examDetailQuery.data
    ? formatCourseSubjectLine(examDetailQuery.data)
    : `Attempt #${payload.attempt.attempt_number}`

  return (
    <LiveAttemptWorkspace
      instituteId={instituteId}
      examId={examId}
      attemptId={attemptId}
      payload={payload}
      subtitle={subtitle}
      onSyncAuthoritative={onSyncAuthoritative}
    />
  )
}

function LiveAttemptWorkspace({
  instituteId,
  examId,
  attemptId,
  payload,
  subtitle,
  onSyncAuthoritative,
}: {
  instituteId: string
  examId: string
  attemptId: string
  payload: CompetitiveAttemptPayload
  subtitle: string
  onSyncAuthoritative: () => Promise<CompetitiveAttemptPayload | undefined>
}) {
  const router = useRouter()
  const [submitDialogOpen, setSubmitDialogOpen] = React.useState(false)
  const [mobilePaletteOpen, setMobilePaletteOpen] = React.useState(false)

  const controller = useExamAttemptController({
    instituteId,
    examId,
    attemptId,
    payload,
    onSyncAuthoritative,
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

  const timerUrgency = getTimerUrgency(remainingSeconds)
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

  // Keyboard shortcuts for fast navigation (Alt+Left / Alt+Right)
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
      {/* Desktop Dedicated Exam Header matching UI reference */}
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
            {/* Authoritative Server Countdown Pill */}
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

            <button
              type="button"
              onClick={openSubmitDialog}
              disabled={isSubmitting || isReconcilingExpiry}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-exam-header-border bg-white/5 px-4 text-sm font-semibold text-exam-header-foreground transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
            >
              <LogOutIcon className="size-4" aria-hidden="true" />
              <span>End Exam</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header matching phone mockup #2 */}
      <header className="sticky top-0 z-30 bg-card lg:hidden">
        <div className="flex h-14 items-center justify-between gap-2 border-b border-border px-3">
          <button
            type="button"
            onClick={openSubmitDialog}
            aria-label="End or submit examination"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </button>

          <h1 className="min-w-0 flex-1 truncate text-center text-sm font-bold tracking-tight text-foreground">
            {payload.exam.name}
          </h1>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Examination options"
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
                <span>Review &amp; Submit</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() =>
                  router.push(`/exams/${encodeURIComponent(examId)}`)
                }
              >
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
                <span>Exam Details</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Countdown Strip matching phone mockup #2 */}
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
      </header>

      {/* Status / Warning / Offline / Expiry Banners */}
      {isReconcilingExpiry || !isOnline || bannerMessage || timerUrgency === "warning" || timerUrgency === "critical" ? (
        <div className="mx-auto w-full max-w-[1360px] space-y-2 px-4 pt-3 lg:px-6">
          {isReconcilingExpiry ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-warning/35 bg-warning-soft px-4 py-2.5 text-sm font-medium text-warning-soft-foreground"
            >
              <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              <span>
                Time has expired. Finalizing your examination attempt with the server...
              </span>
            </div>
          ) : null}

          {!isOnline ? (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-error/30 bg-error-soft px-4 py-2.5 text-xs font-medium text-error-soft-foreground sm:text-sm"
            >
              <WifiOffIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>
                No internet connection. Your unsaved choices remain on this screen and will retry automatically when reconnected.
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
              <span>
                Less than 1 minute remaining! Please review and submit your answers.
              </span>
            </div>
          ) : timerUrgency === "warning" ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-warning/30 bg-warning-soft px-4 py-2.5 text-xs font-medium text-warning-soft-foreground sm:text-sm"
            >
              <ClockIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>Less than 5 minutes remaining in this examination.</span>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main Responsive Workspace Grid */}
      <main className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 gap-5 px-4 pt-4 pb-24 lg:grid-cols-12 lg:items-start lg:px-6 lg:py-6">
        {/* Left Main Question Card */}
        <section
          aria-label="Current Question"
          className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:col-span-8 xl:col-span-9 dark:shadow-none"
        >
          {currentQuestion && currentQuestionState ? (
            <>
              {/* Question Card Header matching reference screenshot */}
              <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
                {/* Prev / Question X of Y / Next */}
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

                {/* Type Pill + Marks Pill + Bookmark Toggle */}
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
                    title={
                      currentQuestionState.markedForReview
                        ? "Marked for review"
                        : "Mark for review"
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

              {/* Question Body + Options */}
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

                {/* Answer Save Status Banner matching reference screenshot */}
                <AnswerSaveStatusBanner
                  saveState={currentQuestionState.saveState}
                  isAnswered={currentQuestionState.isAnswered}
                  nowMs={nowMs}
                  disabled={isLocked}
                  onRetry={() => retryQuestionSave(currentQuestion.id)}
                />

                {/* Mobile Clear Answer helper */}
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

              {/* Desktop Bottom Action Bar matching UI reference */}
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
                      <span>Review &amp; Submit</span>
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
              <AlertCircleIcon className="size-6 text-muted-foreground" aria-hidden="true" />
              <p>No questions were found for this examination attempt.</p>
            </div>
          )}
        </section>

        {/* Desktop Right Question Palette Sidebar */}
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

      {/* Mobile Sticky Bottom Navigation Bar matching phone mockup #2 */}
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
            <Button
              type="button"
              onClick={goToNext}
              className="h-11 flex-1"
            >
              <span>Next</span>
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Full-Screen Question Palette Drawer */}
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

      {/* Final Submission Review & Confirmation Dialog */}
      <ExamSubmitDialog
        open={submitDialogOpen}
        onOpenChange={setSubmitDialogOpen}
        examName={payload.exam.name}
        remainingSeconds={remainingSeconds}
        summary={summary}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onRetryFailedSaves={retryFailedSaves}
        onConfirmSubmit={handleConfirmSubmit}
      />
    </div>
  )
}

export function QuestionStem({ question }: { question: CompetitiveAttemptQuestion }) {
  const { text, imageUrls } = React.useMemo(
    () => extractContentParts(question.content),
    [question.content]
  )
  const isMulti = isMultipleChoiceQuestion(question.type)

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <p className="text-base font-bold leading-relaxed text-foreground sm:text-lg whitespace-pre-wrap">
          {text || "Question content unavailable"}
        </p>
        {isMulti ? (
          <p className="text-xs font-medium text-muted-foreground">
            Select all options that apply.
          </p>
        ) : null}
      </div>

      {imageUrls.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {imageUrls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="overflow-hidden rounded-xl border border-border bg-surface-subtle p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Question figure ${index + 1}`}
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

export function QuestionOptionsList({
  question,
  selectedOptionIds,
  disabled,
  onSelectOption,
}: {
  question: CompetitiveAttemptQuestion
  selectedOptionIds: string[]
  disabled: boolean
  onSelectOption: (optionId: string) => void
}) {
  const isMulti = isMultipleChoiceQuestion(question.type)

  return (
    <div
      role={isMulti ? "group" : "radiogroup"}
      aria-label="Answer options"
      className="space-y-3"
    >
      {question.options.map((option, index) => {
        const selected = selectedOptionIds.includes(option.id)
        const { text, imageUrls } = extractContentParts(option.content)
        const letter = getOptionLetter(index)

        return (
          <button
            key={option.id}
            type="button"
            role={isMulti ? "checkbox" : "radio"}
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onSelectOption(option.id)}
            className={cn(
              "group flex min-h-12 w-full items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-65",
              selected
                ? "border-primary bg-primary-soft/65 shadow-xs ring-1 ring-primary/25 dark:shadow-none"
                : "border-border bg-card hover:border-primary/40 hover:bg-surface-subtle"
            )}
          >
            {/* Radio or Checkbox Indicator */}
            <span
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 transition-colors",
                isMulti ? "rounded-md" : "rounded-full",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted-foreground/45 bg-card group-hover:border-primary/60"
              )}
              aria-hidden="true"
            >
              {selected ? (
                isMulti ? (
                  <CheckIcon className="size-3.5" strokeWidth={3} />
                ) : (
                  <span className="size-2 rounded-full bg-primary-foreground" />
                )
              ) : null}
            </span>

            {/* Option Letter + Content */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start gap-2.5 text-sm leading-relaxed sm:text-[15px]">
                <span
                  className={cn(
                    "shrink-0 font-bold",
                    selected ? "text-primary-soft-foreground" : "text-muted-foreground"
                  )}
                >
                  {letter}
                </span>
                <span
                  className={cn(
                    "font-medium whitespace-pre-wrap",
                    selected ? "text-foreground" : "text-foreground/90"
                  )}
                >
                  {text || `Option ${letter}`}
                </span>
              </div>

              {imageUrls.length > 0 ? (
                <div className="flex flex-wrap gap-2 pl-5">
                  {imageUrls.map((url, imageIndex) => (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={`${url}-${imageIndex}`}
                      src={url}
                      alt={`Option ${letter} image ${imageIndex + 1}`}
                      className="max-h-40 rounded-lg border border-border object-contain"
                      loading="lazy"
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </button>
        )
      })}
    </div>
  )
}

export function AnswerSaveStatusBanner({
  saveState,
  isAnswered,
  nowMs,
  disabled,
  onRetry,
}: {
  saveState: QuestionSaveState
  isAnswered: boolean
  nowMs: number
  disabled: boolean
  onRetry: () => void
}) {
  if (saveState.phase === "saving" || saveState.phase === "dirty") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-xl border border-info/25 bg-info-soft/75 px-3.5 py-2.5 text-xs font-medium text-info-soft-foreground sm:text-sm"
      >
        <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        <span>Saving answer...</span>
      </div>
    )
  }

  if (saveState.phase === "failed") {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-error/30 bg-error-soft px-3.5 py-2.5 text-xs font-medium text-error-soft-foreground sm:text-sm"
      >
        <span className="inline-flex items-center gap-2">
          <AlertTriangleIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {saveState.errorMessage ??
              "Could not save answer. Your selection is preserved locally."}
          </span>
        </span>
        <Button
          type="button"
          size="xs"
          variant="outline"
          disabled={disabled}
          onClick={onRetry}
          className="border-error/30 bg-card text-error-soft-foreground hover:bg-error-soft/60"
        >
          <RefreshCwIcon className="size-3" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    )
  }

  if (saveState.phase === "conflict") {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs font-medium text-warning-soft-foreground sm:text-sm"
      >
        <AlertCircleIcon className="size-4 shrink-0" aria-hidden="true" />
        <span>
          {saveState.errorMessage ??
            "This question was updated elsewhere. Latest saved state synced."}
        </span>
      </div>
    )
  }

  if (saveState.phase === "saved") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft/75 px-3.5 py-2.5 text-xs font-medium text-success-soft-foreground sm:text-sm"
      >
        <CheckCircle2Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>
          <strong>Answer saved</strong>{" "}
          <span className="font-normal opacity-85">
            {formatRelativeSavedTime(saveState.savedAt, nowMs)}
          </span>
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground sm:text-sm">
      <InfoIcon className="size-4 shrink-0" aria-hidden="true" />
      <span>
        {isAnswered
          ? "Changes are saved automatically."
          : "Select an answer option. Your response will save automatically."}
      </span>
    </div>
  )
}

function collectBasicInstructions(raw: string | null | undefined): string[] {
  if (!raw) {
    return []
  }
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s+/, "").trim())
    .filter(Boolean)
}
