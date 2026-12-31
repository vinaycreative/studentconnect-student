import { normalizeHttpError } from "@/lib/http"
import type { MappedAttemptError } from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import type {
  PracticeAttemptHistoryItem,
  PracticeTabCounts,
  PracticeTabId,
  PracticeTest,
  PracticeTestStatus,
} from "@/features/practice/types"

export const PRACTICE_TABS: ReadonlyArray<{ id: PracticeTabId; label: string }> = [
  { id: "all", label: "All Tests" },
  { id: "unattempted", label: "Not Attempted" },
  { id: "in_progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
]

export function getPracticeStatusMeta(status: PracticeTestStatus): {
  label: string
  variant: "secondary" | "info" | "success"
} {
  switch (status) {
    case "completed":
      return { label: "Completed", variant: "success" }
    case "in_progress":
      return { label: "In Progress", variant: "info" }
    case "unattempted":
      return { label: "Not Attempted", variant: "secondary" }
  }
}

export function formatPracticeDuration(
  durationMinutes: number | null | undefined,
  options?: { compact?: boolean }
): string {
  if (durationMinutes === null || durationMinutes === undefined || durationMinutes <= 0) {
    return "Untimed"
  }
  return options?.compact
    ? `${durationMinutes} min`
    : `${durationMinutes} ${durationMinutes === 1 ? "Minute" : "Minutes"}`
}

export function formatPracticeAttemptLimit(
  attemptLimit: number | null | undefined
): string {
  if (attemptLimit === null || attemptLimit === undefined || attemptLimit <= 0) {
    return "Unlimited Attempts"
  }
  if (attemptLimit === 1) {
    return "1 Attempt"
  }
  return `${attemptLimit} Attempts`
}

export function computePracticeTabCounts(tests: PracticeTest[]): PracticeTabCounts {
  const counts: PracticeTabCounts = {
    all: tests.length,
    unattempted: 0,
    in_progress: 0,
    completed: 0,
  }
  for (const test of tests) {
    counts[test.status] += 1
  }
  return counts
}

/**
 * Formats server-derived elapsed duration between `started_at` and `submitted_at`.
 * Returns `null` when either timestamp is unavailable or invalid.
 */
export function formatElapsedTime(
  startedAt: string | null | undefined,
  submittedAt: string | null | undefined
): string | null {
  if (!startedAt || !submittedAt) {
    return null
  }
  const startMs = Date.parse(startedAt)
  const endMs = Date.parse(submittedAt)
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return null
  }
  const totalSeconds = Math.floor((endMs - startMs) / 1000)
  if (totalSeconds < 60) {
    return `${totalSeconds}s`
  }
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes < 60) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  const remMinutes = minutes % 60
  return remMinutes > 0 ? `${hours}h ${remMinutes}m` : `${hours}h`
}

export function computeAccuracyPercentage(
  correct: number | null | undefined,
  incorrect: number | null | undefined
): number | null {
  if (
    correct === null ||
    correct === undefined ||
    incorrect === null ||
    incorrect === undefined
  ) {
    return null
  }
  const totalAttempted = correct + incorrect
  if (totalAttempted <= 0) {
    return null
  }
  return Math.round((correct / totalAttempted) * 100)
}

export function formatScoreRatio(
  obtained: number | null | undefined,
  maximum: number | null | undefined
): string | null {
  if (
    obtained === null ||
    obtained === undefined ||
    maximum === null ||
    maximum === undefined
  ) {
    return null
  }
  return `${formatMarksNumber(obtained)} / ${formatMarksNumber(maximum)}`
}

export function findBestCompletedAttempt(
  attempts: PracticeAttemptHistoryItem[]
): PracticeAttemptHistoryItem | null {
  let best: PracticeAttemptHistoryItem | null = null
  for (const item of attempts) {
    if (item.status !== "evaluated" && item.status !== "expired") {
      continue
    }
    if (item.obtained_marks === null) {
      continue
    }
    if (!best || (best.obtained_marks ?? -Infinity) < item.obtained_marks) {
      best = item
    }
  }
  return best
}

/**
 * Computes real improvement comparing the current finalized attempt against
 * the best previous completed attempt from backend attempt history.
 * Returns `null` when no previous completed attempt exists.
 */
export function computePracticeImprovement(
  history: PracticeAttemptHistoryItem[],
  currentAttemptId: string
): {
  previousBestMarks: number
  currentMarks: number
  maximumMarks: number
  deltaMarks: number
} | null {
  const current = history.find((item) => item.id === currentAttemptId)
  if (
    !current ||
    current.obtained_marks === null ||
    current.maximum_marks === null
  ) {
    return null
  }

  const earlierCompleted = history.filter(
    (item) =>
      item.id !== currentAttemptId &&
      item.attempt_number < current.attempt_number &&
      (item.status === "evaluated" || item.status === "expired") &&
      item.obtained_marks !== null
  )

  const previousBest = findBestCompletedAttempt(earlierCompleted)
  if (!previousBest || previousBest.obtained_marks === null) {
    return null
  }

  const deltaMarks = Number(
    (current.obtained_marks - previousBest.obtained_marks).toFixed(2)
  )

  return {
    previousBestMarks: previousBest.obtained_marks,
    currentMarks: current.obtained_marks,
    maximumMarks: current.maximum_marks,
    deltaMarks,
  }
}

export function extractExplanationText(
  explanation: Record<string, unknown> | null | undefined
): string | null {
  if (!explanation || typeof explanation !== "object") {
    return null
  }
  for (const key of ["text", "body", "content", "description", "summary", "note"]) {
    const value = explanation[key]
    if (typeof value === "string" && value.trim()) {
      return value.trim()
    }
  }
  return null
}

export function mapPracticeError(error: unknown): MappedAttemptError {
  const normalized = normalizeHttpError(error)
  const code = normalized.code

  if (code === "SUBSCRIPTION_READ_ONLY") {
    return {
      title: "Limited access",
      message:
        "Examination participation is temporarily unavailable. Please contact your institute for assistance.",
      code,
      retryable: false,
    }
  }

  if (code === "PRACTICE_ENROLLMENT_REQUIRED") {
    return {
      title: "Select an enrollment",
      message:
        "You have more than one eligible enrollment for this practice test. Please contact your institute if you need to select an enrollment.",
      code,
      retryable: false,
      needsEnrollmentSelection: true,
    }
  }

  if (code === "PRACTICE_ATTEMPT_LIMIT_REACHED") {
    return {
      title: "Attempt limit reached",
      message:
        "You have used all permitted attempts for this practice test.",
      code,
      retryable: false,
      limitReached: true,
    }
  }

  if (code === "PRACTICE_NOT_ELIGIBLE") {
    return {
      title: "Not eligible for this practice test",
      message: "Your current enrollment is not eligible to take this practice test.",
      code,
      retryable: false,
      notEligible: true,
    }
  }

  if (code === "PRACTICE_TEST_NOT_AVAILABLE" || code === "PRACTICE_TEST_NOT_READY") {
    return {
      title: "Practice test unavailable",
      message:
        code === "PRACTICE_TEST_NOT_READY"
          ? "Questions for this practice test are not ready yet."
          : "This practice test is not currently open for new attempts.",
      code,
      retryable: false,
    }
  }

  if (code === "PRACTICE_ATTEMPT_EXPIRED") {
    return {
      title: "Practice attempt expired",
      message:
        "The time limit for this practice attempt has ended. Further answer changes are disabled.",
      code,
      retryable: false,
      attemptExpired: true,
    }
  }

  if (code === "PRACTICE_ANSWER_VERSION_CONFLICT") {
    return {
      title: "Answer updated in another session",
      message:
        "This question was updated elsewhere. We synchronized the latest saved answer from the server.",
      code,
      retryable: false,
      versionConflict: true,
    }
  }

  if (code === "PRACTICE_ATTEMPT_NOT_ACTIVE") {
    return {
      title: "Attempt is already completed",
      message: "This practice attempt has been finalized and can no longer be edited.",
      code,
      retryable: false,
      attemptNotActive: true,
    }
  }

  if (code === "PRACTICE_ANSWER_INVALID") {
    return {
      title: "Invalid answer selection",
      message: "One or more selected options are not valid for this question.",
      code,
      retryable: false,
    }
  }

  if (code === "PRACTICE_REVIEW_NOT_AVAILABLE") {
    return {
      title: "Review not available yet",
      message: "Answer review is available once the practice attempt is completed.",
      code,
      retryable: false,
    }
  }

  if (
    code === "PRACTICE_ATTEMPT_NOT_FOUND" ||
    code === "PRACTICE_TEST_NOT_FOUND" ||
    normalized.status === 404
  ) {
    return {
      title: "Practice test not found",
      message:
        "This practice test or attempt could not be found under your account and selected institute.",
      code,
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Access denied",
      message: "You do not have permission to access this practice test.",
      code,
      retryable: false,
      notEligible: true,
    }
  }

  if (
    normalized.status === null ||
    normalized.code === "ERR_NETWORK" ||
    normalized.code === "ECONNABORTED"
  ) {
    return {
      title: "Connection issue",
      message:
        "We could not reach the server. Your unsaved selection is kept on this page so you can retry once connected.",
      code,
      retryable: true,
    }
  }

  return {
    title: "Unable to process practice test",
    message:
      normalized.message || "Something went wrong while loading this practice test.",
    code,
    retryable: true,
  }
}
