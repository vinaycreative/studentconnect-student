"use client"

import * as React from "react"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  BookmarkIcon,
  CheckCircle2Icon,
  ClockIcon,
  HelpCircleIcon,
  ListChecksIcon,
  Loader2Icon,
  RefreshCwIcon,
  SendIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatTimerClock, getTimerUrgency } from "@/features/exams/attempt-utils"
import { cn } from "@/lib/utils"

type ExamSubmitDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  examName: string
  remainingSeconds: number
  isUntimed?: boolean
  title?: string
  submitLabel?: string
  backLabel?: string
  summary: {
    total: number
    answered: number
    unanswered: number
    markedForReview: number
    failedSaves: number
    pendingSaves: number
  }
  isSubmitting: boolean
  submitError: string | null
  onRetryFailedSaves: () => Promise<boolean>
  onConfirmSubmit: () => Promise<boolean>
}

export function ExamSubmitDialog({
  open,
  onOpenChange,
  examName,
  remainingSeconds,
  isUntimed = false,
  title = "Review & Submit Exam",
  submitLabel = "Submit Final Exam",
  backLabel = "Back to Exam",
  summary,
  isSubmitting,
  submitError,
  onRetryFailedSaves,
  onConfirmSubmit,
}: ExamSubmitDialogProps) {
  const [retrying, setRetrying] = React.useState(false)
  const urgency = getTimerUrgency(remainingSeconds)

  const handleRetrySaves = async () => {
    setRetrying(true)
    try {
      await onRetryFailedSaves()
    } finally {
      setRetrying(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) {
          return
        }
        onOpenChange(next)
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting}
        className="sm:max-w-[520px]"
      >
        <DialogHeader className="pb-2">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Confirm your final submission for{" "}
            <span className="font-semibold text-foreground">{examName}</span>.
            Once submitted, you cannot change your answers.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto px-5 pb-5 sm:px-6">
          {/* Remaining time highlight (hidden for untimed practice tests) */}
          {isUntimed ? (
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm text-foreground">
              <span className="inline-flex items-center gap-2 font-medium">
                <ClockIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>Timing</span>
              </span>
              <span className="font-semibold text-foreground">Untimed</span>
            </div>
          ) : (
            <div
              className={cn(
                "flex items-center justify-between rounded-xl border px-4 py-3 text-sm tabular-nums",
                urgency === "critical" || urgency === "expired"
                  ? "border-error/30 bg-error-soft text-error-soft-foreground"
                  : urgency === "warning"
                    ? "border-warning/30 bg-warning-soft text-warning-soft-foreground"
                    : "border-border bg-surface-subtle text-foreground"
              )}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <ClockIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>Remaining Time</span>
              </span>
              <span className="font-mono text-base font-bold">
                {formatTimerClock(remainingSeconds)}
              </span>
            </div>
          )}

          {/* Summary Stat Grid */}
          <div className="grid grid-cols-2 gap-3 tabular-nums">
            <SummaryTile
              icon={ListChecksIcon}
              label="Total Questions"
              value={summary.total}
              tone="neutral"
            />
            <SummaryTile
              icon={CheckCircle2Icon}
              label="Answered"
              value={summary.answered}
              tone="success"
            />
            <SummaryTile
              icon={HelpCircleIcon}
              label="Unanswered"
              value={summary.unanswered}
              tone={summary.unanswered > 0 ? "warning" : "neutral"}
            />
            <SummaryTile
              icon={BookmarkIcon}
              label="Marked for Review"
              value={summary.markedForReview}
              tone={summary.markedForReview > 0 ? "purple" : "neutral"}
            />
          </div>

          {/* Pending / Failed Save Warnings */}
          {summary.failedSaves > 0 ? (
            <div
              role="alert"
              className="space-y-2.5 rounded-xl border border-error/30 bg-error-soft px-4 py-3 text-xs text-error-soft-foreground"
            >
              <div className="flex items-start gap-2">
                <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong>
                    {summary.failedSaves}{" "}
                    {summary.failedSaves === 1 ? "answer has" : "answers have"}{" "}
                    not been saved to the server yet.
                  </strong>{" "}
                  Retry saving before submitting so your latest choices are recorded.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={retrying || isSubmitting}
                onClick={() => void handleRetrySaves()}
                className="h-8 border-error/30 bg-card text-error-soft-foreground hover:bg-error-soft/60"
              >
                {retrying ? (
                  <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCwIcon className="size-3.5" aria-hidden="true" />
                )}
                <span>Retry Saving</span>
              </Button>
            </div>
          ) : summary.pendingSaves > 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-info/25 bg-info-soft px-4 py-3 text-xs text-info-soft-foreground">
              <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              <span>
                Saving {summary.pendingSaves} pending{" "}
                {summary.pendingSaves === 1 ? "change" : "changes"}. Submitting
                will wait for them to finish first.
              </span>
            </div>
          ) : null}

          {/* Submission Error Banner */}
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error-soft px-4 py-3 text-xs text-error-soft-foreground"
            >
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{submitError}</p>
            </div>
          ) : null}
        </div>

        <DialogFooter className="sm:grid sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="w-full"
          >
            {backLabel}
          </Button>
          <Button
            type="button"
            onClick={() => void onConfirmSubmit()}
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <SendIcon className="size-4" aria-hidden="true" />
                <span>{submitLabel}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SummaryTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  tone: "neutral" | "success" | "warning" | "purple"
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border p-3.5",
        tone === "success"
          ? "border-success/25 bg-success-soft/50"
          : tone === "warning"
            ? "border-warning/25 bg-warning-soft/50"
            : tone === "purple"
              ? "border-purple-soft-foreground/20 bg-purple-soft/50"
              : "border-border bg-surface-subtle"
      )}
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          tone === "success"
            ? "bg-success-soft text-success-soft-foreground"
            : tone === "warning"
              ? "bg-warning-soft text-warning-soft-foreground"
              : tone === "purple"
                ? "bg-purple-soft text-purple-soft-foreground"
                : "bg-card text-muted-foreground"
        )}
        aria-hidden="true"
      >
        <Icon className="size-4.5" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="text-lg font-bold leading-tight text-foreground">{value}</p>
      </div>
    </div>
  )
}
