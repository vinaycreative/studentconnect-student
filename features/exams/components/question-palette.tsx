"use client"

import * as React from "react"
import {
  BookmarkIcon,
  ChevronLeftIcon,
  SendIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type {
  CompetitiveAttemptQuestion,
  QuestionSaveState,
} from "@/features/exams/types"
import { cn } from "@/lib/utils"

type PaletteSummary = {
  total: number
  answered: number
  unanswered: number
  markedForReview: number
  failedSaves: number
}

type QuestionPaletteProps = {
  questions: CompetitiveAttemptQuestion[]
  currentIndex: number
  summary: PaletteSummary
  getQuestionState: (question: CompetitiveAttemptQuestion) => {
    isAnswered: boolean
    markedForReview: boolean
    saveState: QuestionSaveState
  }
  onSelectQuestion: (index: number) => void
  onReviewSubmit: () => void
  disabled?: boolean
}

export function QuestionPalettePanel({
  questions,
  currentIndex,
  summary,
  getQuestionState,
  onSelectQuestion,
  onReviewSubmit,
  disabled = false,
}: QuestionPaletteProps) {
  return (
    <aside
      aria-label="Question Palette"
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:shadow-none"
    >
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold tracking-tight text-foreground">
            Question Palette
          </h2>
        </div>

        {/* Legend matching reference screenshot */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-3 rounded-[4px] border border-success/40 bg-success-soft"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground/85">
              Answered ({summary.answered})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-3 rounded-[4px] border border-border bg-card"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground/85">
              Not Answered ({summary.unanswered})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookmarkIcon
              className="size-3.5 fill-purple-soft-foreground text-purple-soft-foreground"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground/85">
              Marked ({summary.markedForReview})
            </span>
          </span>
        </div>

        {/* 5-column Question Number Grid */}
        <PaletteGrid
          questions={questions}
          currentIndex={currentIndex}
          getQuestionState={getQuestionState}
          onSelectQuestion={onSelectQuestion}
        />
      </div>

      {/* Pinned Review & Submit Footer */}
      <div className="border-t border-border bg-card p-4">
        <Button
          type="button"
          onClick={onReviewSubmit}
          disabled={disabled}
          className="h-11 w-full"
        >
          <SendIcon className="size-4" aria-hidden="true" />
          <span>Review &amp; Submit</span>
        </Button>
      </div>
    </aside>
  )
}

export function MobileQuestionPaletteDrawer({
  open,
  onClose,
  questions,
  currentIndex,
  summary,
  getQuestionState,
  onSelectQuestion,
  onReviewSubmit,
  disabled = false,
}: QuestionPaletteProps & {
  open: boolean
  onClose: () => void
}) {
  if (!open) {
    return null
  }

  return (
    <MobileQuestionPaletteContent
      key={currentIndex}
      onClose={onClose}
      questions={questions}
      currentIndex={currentIndex}
      summary={summary}
      getQuestionState={getQuestionState}
      onSelectQuestion={onSelectQuestion}
      onReviewSubmit={onReviewSubmit}
      disabled={disabled}
    />
  )
}

function MobileQuestionPaletteContent({
  onClose,
  questions,
  currentIndex,
  summary,
  getQuestionState,
  onSelectQuestion,
  onReviewSubmit,
  disabled = false,
}: QuestionPaletteProps & {
  onClose: () => void
}) {
  const [previewIndex, setPreviewIndex] = React.useState(currentIndex)

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-card lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Question Palette"
    >
      {/* Top Bar matching mobile mockup #3 */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to question"
          className="inline-flex size-10 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeftIcon className="size-5" aria-hidden="true" />
        </button>
        <h2 className="text-base font-bold tracking-tight text-foreground">
          Question Palette
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close palette"
          className="inline-flex size-10 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Legend + Grid */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <ul className="space-y-2.5 text-sm tabular-nums">
          <li className="flex items-center gap-2.5">
            <span
              className="size-3.5 rounded-[4px] border border-success/40 bg-success-soft"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground">
              Answered ({summary.answered})
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <span
              className="size-3.5 rounded-[4px] border border-border bg-card"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground">
              Not Answered ({summary.unanswered})
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <BookmarkIcon
              className="size-4 fill-purple-soft-foreground text-purple-soft-foreground"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground">
              Marked ({summary.markedForReview})
            </span>
          </li>
        </ul>

        <PaletteGrid
          questions={questions}
          currentIndex={previewIndex}
          getQuestionState={getQuestionState}
          onSelectQuestion={(index) => setPreviewIndex(index)}
        />
      </div>

      {/* Bottom Action Buttons matching mobile mockup #3 */}
      <div className="shrink-0 space-y-2 border-t border-border bg-card px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button
          type="button"
          onClick={() => {
            onSelectQuestion(previewIndex)
            onClose()
          }}
          className="h-11 w-full"
        >
          Go to Question {previewIndex + 1}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            onClose()
            onReviewSubmit()
          }}
          className="h-10 w-full"
        >
          <SendIcon className="size-4" aria-hidden="true" />
          <span>Review &amp; Submit</span>
        </Button>
      </div>
    </div>
  )
}

function PaletteGrid({
  questions,
  currentIndex,
  getQuestionState,
  onSelectQuestion,
}: {
  questions: CompetitiveAttemptQuestion[]
  currentIndex: number
  getQuestionState: (question: CompetitiveAttemptQuestion) => {
    isAnswered: boolean
    markedForReview: boolean
    saveState: QuestionSaveState
  }
  onSelectQuestion: (index: number) => void
}) {
  return (
    <div
      className="grid grid-cols-5 gap-2.5"
      role="group"
      aria-label="Questions"
    >
      {questions.map((question, index) => {
        const state = getQuestionState(question)
        const isCurrent = index === currentIndex
        const hasSaveError = state.saveState.phase === "failed"

        const statusLabel = [
          `Question ${index + 1}`,
          state.isAnswered ? "answered" : "not answered",
          state.markedForReview ? "marked for review" : null,
          isCurrent ? "current" : null,
          hasSaveError ? "save failed" : null,
        ]
          .filter(Boolean)
          .join(", ")

        return (
          <button
            key={question.id}
            type="button"
            onClick={() => onSelectQuestion(index)}
            aria-label={statusLabel}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "relative flex h-11 min-w-0 items-center justify-center rounded-xl border text-sm font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCurrent
                ? "border-primary bg-primary text-primary-foreground shadow-xs ring-2 ring-primary/25 dark:shadow-none"
                : state.isAnswered
                  ? "border-success/35 bg-success-soft text-success-soft-foreground hover:border-success/60"
                  : state.markedForReview
                    ? "border-purple-soft-foreground/30 bg-purple-soft/60 text-foreground hover:border-purple-soft-foreground/60"
                    : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-surface-subtle"
            )}
          >
            {index + 1}

            {/* Bookmark badge for Marked for Review (orthogonal to answered state) */}
            {state.markedForReview ? (
              <span
                className={cn(
                  "pointer-events-none absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full shadow-xs",
                  isCurrent
                    ? "bg-card text-purple-soft-foreground"
                    : "bg-purple-soft-foreground text-white"
                )}
                aria-hidden="true"
              >
                <BookmarkIcon className="size-2.5 fill-current" />
              </span>
            ) : null}

            {/* Subtle save-failure indicator dot */}
            {hasSaveError ? (
              <span
                className="pointer-events-none absolute -bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-error"
                aria-hidden="true"
              />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
