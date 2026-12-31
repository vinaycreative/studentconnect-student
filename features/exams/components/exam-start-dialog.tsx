"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  ClockIcon,
  GraduationCapIcon,
  InfoIcon,
  LayersIcon,
  ListChecksIcon,
  Loader2Icon,
  PlayIcon,
  SparklesIcon,
  ClipboardCheckIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { siteConfig } from "@/config/site"
import { mapAttemptError } from "@/features/exams/attempt-utils"
import { useStartOrResumeAttemptMutation } from "@/features/exams/hooks/use-exam-attempt"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import type { StudentExam } from "@/features/exams/types"
import {
  formatAttemptLimitLabel,
  formatCourseSubjectLine,
  formatDurationLabel,
  formatMarksNumber,
  getExamDurationMinutes,
} from "@/features/exams/utils"
import { cn } from "@/lib/utils"

type ExamStartDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  instituteId: string
  exam: StudentExam
  instructionLines: string[]
  /** If true, renders inline as a full-page start/resume confirmation card instead of a modal. */
  inline?: boolean
  onRefreshExam?: () => void
}

export function ExamBrandWordmark({
  inverted = false,
  className,
}: {
  inverted?: boolean
  className?: string
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg",
          inverted
            ? "bg-primary text-primary-foreground"
            : "bg-primary text-primary-foreground"
        )}
        aria-hidden="true"
      >
        <GraduationCapIcon className="size-4.5" strokeWidth={2.2} />
      </span>
      <span
        className={cn(
          "text-[15px] font-bold tracking-tight",
          inverted ? "text-exam-header-foreground" : "text-foreground"
        )}
      >
        {siteConfig.name}
      </span>
    </div>
  )
}

function buildEffectiveInstructions(
  instructionLines: string[],
  exam: StudentExam,
  isResume: boolean
): string[] {
  const defaults = isResume
    ? [
        "Your existing active attempt and saved answers will be restored.",
        "Your server-authoritative countdown timer continues from your original start time.",
        "Answers are saved automatically as you select or update options.",
        "Once the time ends, your exam will be submitted automatically.",
      ]
    : [
        "Read each question carefully before selecting your answer.",
        "Answers are saved automatically.",
        "You can navigate between questions using Next, Previous or the question panel.",
        "Once the time ends, your exam will be submitted automatically.",
      ]

  const merged: string[] = []
  const seen = new Set<string>()
  const push = (text: string) => {
    const cleaned = text.trim()
    if (!cleaned) {
      return
    }
    const key = cleaned.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(cleaned)
    }
  }

  for (const line of instructionLines) {
    push(line)
  }
  for (const fallback of defaults) {
    push(fallback)
  }
  if (exam.marking.negative_marks && exam.marking.negative_marks > 0) {
    push(
      "Negative marking applies to incorrect answers according to the exam marking scheme."
    )
  }

  return merged
}

function formatMarkingSummary(exam: StudentExam): {
  primary: string
  secondary: string | null
  compact: string
} {
  const pos = exam.marking.positive_marks
  const neg = exam.marking.negative_marks
  const hasPos = pos !== null && pos !== undefined
  const hasNeg = neg !== null && neg !== undefined

  if (!hasPos && !hasNeg) {
    return {
      primary: "As per exam rules",
      secondary: null,
      compact: "Standard marking",
    }
  }

  const posText = hasPos
    ? `+${formatMarksNumber(pos)} total positive marks`
    : null
  const negText = hasNeg
    ? neg > 0
      ? `−${formatMarksNumber(neg)} total negative marks`
      : "No negative marking"
    : null

  const compactParts: string[] = []
  if (hasPos) {
    compactParts.push(`+${formatMarksNumber(pos)}`)
  }
  if (hasNeg) {
    compactParts.push(neg > 0 ? `−${formatMarksNumber(neg)}` : "No negative")
  }

  return {
    primary: posText ?? negText ?? "As per exam rules",
    secondary: posText && negText ? negText : null,
    compact:
      compactParts.length > 0
        ? `${compactParts.join(" / ")} Marking Scheme`
        : "Marking Scheme",
  }
}

export function ExamStartDialog({
  open,
  onOpenChange,
  instituteId,
  exam,
  instructionLines,
  inline = false,
  onRefreshExam,
}: ExamStartDialogProps) {
  const content = (
    <ExamStartPanel
      instituteId={instituteId}
      exam={exam}
      instructionLines={instructionLines}
      onClose={() => onOpenChange(false)}
      onRefreshExam={onRefreshExam}
      isDialog={!inline}
    />
  )

  if (inline) {
    return (
      <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-lg dark:shadow-none">
        {content}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[660px] p-0"
      >
        <DialogTitle className="sr-only">
          {exam.attempt_availability.status === "in_progress"
            ? `Resume ${exam.name}`
            : `Start ${exam.name}`}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Review instructions, marking rules, duration, and attempt limits before proceeding.
        </DialogDescription>
        {content}
      </DialogContent>
    </Dialog>
  )
}

function ExamStartPanel({
  instituteId,
  exam,
  instructionLines,
  onClose,
  onRefreshExam,
  isDialog,
}: {
  instituteId: string
  exam: StudentExam
  instructionLines: string[]
  onClose: () => void
  onRefreshExam?: () => void
  isDialog: boolean
}) {
  const router = useRouter()
  const { isWritable } = useActiveInstituteContext()
  const startMutation = useStartOrResumeAttemptMutation(instituteId, exam.id)
  const submitLockRef = React.useRef(false)
  const [mobileInstructionsOpen, setMobileInstructionsOpen] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [needsEnrollmentPick, setNeedsEnrollmentPick] = React.useState(
    exam.participation.length > 1
  )
  const [selectedEnrollmentId, setSelectedEnrollmentId] = React.useState<string>(
    exam.participation.length === 1
      ? exam.participation[0]!.enrollment_id
      : ""
  )

  const isResume = exam.attempt_availability.status === "in_progress"
  const durationLabel =
    formatDurationLabel(getExamDurationMinutes(exam)) ?? "Per schedule"
  const totalQuestionsLabel =
    exam.total_questions !== null && exam.total_questions > 0
      ? String(exam.total_questions)
      : "—"
  const maxMarksLabel =
    exam.maximum_marks > 0 ? formatMarksNumber(exam.maximum_marks) : "—"
  const attemptLimitLabel = formatAttemptLimitLabel(
    exam.attempt_availability.maximum_attempts_per_enrollment
  )
  const courseSubjectLine = formatCourseSubjectLine(exam)
  const markingSummary = formatMarkingSummary(exam)
  const effectiveInstructions = React.useMemo(
    () => buildEffectiveInstructions(instructionLines, exam, isResume),
    [instructionLines, exam, isResume]
  )

  const handleConfirmStart = async () => {
    if (submitLockRef.current || startMutation.isPending) {
      return
    }
    if (needsEnrollmentPick && !selectedEnrollmentId) {
      setErrorMessage("Please select an enrollment to continue.")
      return
    }

    submitLockRef.current = true
    setErrorMessage(null)

    try {
      const payload = await startMutation.mutateAsync(
        selectedEnrollmentId ? { enrollment_id: selectedEnrollmentId } : undefined
      )
      const destination = `/exams/${encodeURIComponent(exam.id)}/attempt?attemptId=${encodeURIComponent(payload.attempt.id)}`
      onClose()
      router.push(destination)
    } catch (error) {
      const mapped = mapAttemptError(error)
      if (mapped.needsEnrollmentSelection) {
        setNeedsEnrollmentPick(true)
      }
      setErrorMessage(mapped.message)
      if (mapped.limitReached || mapped.notEligible || !mapped.retryable) {
        onRefreshExam?.()
      }
      submitLockRef.current = false
    }
  }

  return (
    <div className="flex max-h-[92dvh] flex-col bg-card sm:max-h-[90dvh]">
      {/* Header matching UI reference */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5 sm:px-6">
        <ExamBrandWordmark />
        {isDialog ? (
          <DialogClose
            aria-label="Close"
            className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </DialogClose>
        ) : (
          <button
            type="button"
            onClick={() => router.push(`/exams/${encodeURIComponent(exam.id)}`)}
            aria-label="Close"
            className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
        {/* Desktop Summary Banner */}
        <div className="hidden items-center gap-4 rounded-2xl border border-border/80 bg-surface-subtle p-4 sm:flex">
          <div
            className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary"
            aria-hidden="true"
          >
            <ClipboardCheckIcon className="size-8" strokeWidth={1.7} />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="truncate text-xl font-bold tracking-tight text-foreground">
              {exam.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="rounded-md px-2.5 py-0.5 text-[11px] font-semibold">
                Online Exam
              </Badge>
              {isResume ? (
                <Badge
                  variant="warning"
                  className="rounded-md px-2.5 py-0.5 text-[11px] font-semibold"
                >
                  Attempt In Progress
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-sm text-muted-foreground">
              {courseSubjectLine}
            </p>
          </div>
        </div>

        {/* Mobile Title Block matching phone #1 */}
        <div className="space-y-1.5 sm:hidden">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {exam.name}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-md px-2.5 py-0.5 text-[11px] font-semibold">
              Online Exam
            </Badge>
            {isResume ? (
              <Badge
                variant="warning"
                className="rounded-md px-2.5 py-0.5 text-[11px] font-semibold"
              >
                In Progress
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">{courseSubjectLine}</p>
        </div>

        {/* Desktop Exam Instructions */}
        <section className="hidden space-y-2.5 sm:block">
          <h3 className="text-sm font-bold text-foreground">
            Exam Instructions
          </h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85">
            {effectiveInstructions.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </section>

        {/* Desktop Stats Grid (3 top + 2 bottom matching reference exactly) */}
        <section className="hidden overflow-hidden rounded-2xl border border-border bg-card sm:block">
          <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
            <div className="flex items-start gap-3 p-4">
              <ListChecksIcon
                className="mt-0.5 size-5 shrink-0 text-foreground/75"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Total Questions
                </p>
                <p className="mt-0.5 text-base font-bold text-foreground tabular-nums">
                  {totalQuestionsLabel}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4">
              <CalendarDaysIcon
                className="mt-0.5 size-5 shrink-0 text-foreground/75"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Maximum Marks
                </p>
                <p className="mt-0.5 text-base font-bold text-foreground tabular-nums">
                  {maxMarksLabel}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4">
              <ClockIcon
                className="mt-0.5 size-5 shrink-0 text-foreground/75"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Duration
                </p>
                <p className="mt-0.5 text-base font-bold text-foreground tabular-nums">
                  {durationLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-border">
            <div className="flex items-start gap-3 p-4">
              <SparklesIcon
                className="mt-0.5 size-5 shrink-0 text-foreground/75"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Marking Scheme
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                  {markingSummary.primary}
                </p>
                {markingSummary.secondary ? (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {markingSummary.secondary}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-start gap-3 p-4">
              <LayersIcon
                className="mt-0.5 size-5 shrink-0 text-foreground/75"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Attempt Limit
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {attemptLimitLabel}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Used: {exam.attempt_availability.attempts_used}
                  {exam.attempt_availability.attempts_remaining !== null
                    ? ` • Remaining: ${exam.attempt_availability.attempts_remaining}`
                    : " • Unlimited remaining"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Mobile Compact Spec List matching phone #1 */}
        <div className="space-y-2.5 sm:hidden">
          <ul className="divide-y divide-border/70 border-y border-border/70">
            <li className="flex items-center gap-3 py-3 text-sm font-medium text-foreground tabular-nums">
              <ListChecksIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                {exam.total_questions !== null
                  ? `${exam.total_questions} Questions`
                  : "Questions per exam"}
              </span>
            </li>
            <li className="flex items-center gap-3 py-3 text-sm font-medium text-foreground tabular-nums">
              <CalendarDaysIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{maxMarksLabel} Marks</span>
            </li>
            <li className="flex items-center gap-3 py-3 text-sm font-medium text-foreground tabular-nums">
              <ClockIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{durationLabel}</span>
            </li>
            <li className="flex items-center gap-3 py-3 text-sm font-medium text-foreground tabular-nums">
              <SparklesIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{markingSummary.compact}</span>
            </li>
            <li className="flex items-center gap-3 py-3 text-sm font-medium text-foreground">
              <LayersIcon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{attemptLimitLabel}</span>
            </li>
          </ul>

          {/* Collapsible View Instructions row */}
          <div className="overflow-hidden rounded-xl border border-border bg-surface-subtle/70">
            <button
              type="button"
              onClick={() => setMobileInstructionsOpen((prev) => !prev)}
              aria-expanded={mobileInstructionsOpen}
              className="flex min-h-11 w-full items-center justify-between px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>View Instructions</span>
              <ChevronRightIcon
                className={cn(
                  "size-4 text-muted-foreground transition-transform duration-150",
                  mobileInstructionsOpen && "rotate-90"
                )}
                aria-hidden="true"
              />
            </button>
            {mobileInstructionsOpen ? (
              <ul className="list-disc space-y-1.5 border-t border-border bg-card py-3 pr-4 pl-8 text-xs leading-relaxed text-foreground/85">
                {effectiveInstructions.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        {/* Multi-enrollment selector when student has >1 eligible enrollment */}
        {needsEnrollmentPick && exam.participation.length > 1 ? (
          <section className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Select Enrollment
            </p>
            <div className="space-y-2">
              {exam.participation.map((entry) => {
                const courseName =
                  exam.courses.find((c) => c.id === entry.course_id)?.name ??
                  "Enrolled course"
                const batchName =
                  exam.batches.find((b) => b.id === entry.batch_id)?.name ??
                  null
                const selected = selectedEnrollmentId === entry.enrollment_id
                return (
                  <button
                    key={entry.enrollment_id}
                    type="button"
                    onClick={() => {
                      setSelectedEnrollmentId(entry.enrollment_id)
                      setErrorMessage(null)
                    }}
                    className={cn(
                      "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-primary bg-primary-soft/60 text-foreground"
                        : "border-border bg-card text-foreground hover:bg-surface-subtle"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{courseName}</p>
                      {batchName ? (
                        <p className="truncate text-xs text-muted-foreground">
                          Batch: {batchName}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={cn(
                        "flex size-4.5 shrink-0 items-center justify-center rounded-full border-2",
                        selected ? "border-primary" : "border-muted-foreground/40"
                      )}
                      aria-hidden="true"
                    >
                      {selected ? (
                        <span className="size-2 rounded-full bg-primary" />
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ) : null}

        {/* Important callout matching reference */}
        <div className="flex items-start gap-3 rounded-xl border border-info/25 bg-info-soft/55 px-4 py-3 text-sm dark:border-info/30">
          <InfoIcon
            className="mt-0.5 size-4.5 shrink-0 text-info-soft-foreground"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-info-soft-foreground sm:text-sm">
              Important
            </p>
            <p className="text-xs leading-relaxed text-foreground/80">
              {isResume
                ? "Your countdown timer continues on the server. Ensure a stable internet connection while resuming your attempt."
                : "Ensure a stable internet connection throughout the exam. Do not refresh or close the browser unless necessary."}
            </p>
          </div>
        </div>

        {/* Inline Error Banner */}
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error-soft px-4 py-3 text-sm text-error-soft-foreground"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        ) : null}
      </div>

      {/* Footer Actions matching UI reference */}
      <div className="grid shrink-0 grid-cols-1 gap-2.5 border-t border-border bg-card px-5 py-4 sm:grid-cols-2 sm:gap-3 sm:px-6">
        {!isWritable ? (
          <p
            role="status"
            className="text-center text-xs text-muted-foreground sm:col-span-2"
          >
            Examination participation is temporarily unavailable. Please contact your institute for assistance.
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          onClick={
            isDialog
              ? onClose
              : () => router.push(`/exams/${encodeURIComponent(exam.id)}`)
          }
          disabled={startMutation.isPending}
          className="hidden h-11 w-full sm:inline-flex"
        >
          Cancel
        </Button>

        <Button
          type="button"
          onClick={() => void handleConfirmStart()}
          disabled={startMutation.isPending || !isWritable}
          className="h-11 w-full"
        >
          {startMutation.isPending ? (
            <>
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
              <span>{isResume ? "Resuming..." : "Starting..."}</span>
            </>
          ) : (
            <>
              <PlayIcon className="size-4" aria-hidden="true" />
              <span>{isResume ? "Resume Exam" : "Start Exam"}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
