import { normalizeHttpError } from "@/lib/http"
import type { ExamBadgeVariant } from "@/features/exams/types"
import { extractExplanationText } from "@/features/practice/utils"
import type { CompetitiveReviewQuestion } from "@/features/results/types"

export { extractExplanationText }

export function getResultOutcomeMeta(status: string | null | undefined): {
  label: string
  variant: ExamBadgeVariant
} {
  switch (status?.toLowerCase()) {
    case "passed":
    case "pass":
      return { label: "Passed", variant: "success" }
    case "failed":
    case "fail":
      return { label: "Failed", variant: "error" }
    case "absent":
      return { label: "Absent", variant: "secondary" }
    case "excused":
      return { label: "Excused", variant: "secondary" }
    case "incomplete":
    case "pending":
      return { label: "Pending", variant: "warning" }
    case "recorded":
      return { label: "Recorded", variant: "info" }
    default:
      if (!status) {
        return { label: "Result Available", variant: "info" }
      }
      return {
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        variant: "secondary",
      }
  }
}

export function getPublicationStatusMeta(status: string): {
  label: string
  variant: ExamBadgeVariant
  description: string
} {
  if (status === "published") {
    return {
      label: "Published",
      variant: "success",
      description: "Official result published by your institute.",
    }
  }
  if (status === "individual_score_available") {
    return {
      label: "Score Available",
      variant: "info",
      description:
        "Your individual score is visible now. Final official publication may follow once the examination closes.",
    }
  }
  return {
    label: "Pending",
    variant: "warning",
    description: "Official results have not been published yet.",
  }
}

/**
 * Determines display outcome of an authorized review question strictly from
 * backend-returned `selected_option_ids` and `correct_option_ids`.
 */
export function getCompetitiveReviewQuestionOutcome(
  question: CompetitiveReviewQuestion
): "correct" | "incorrect" | "unanswered" {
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

export function computeReviewMarksBreakdown(
  questions: CompetitiveReviewQuestion[]
): {
  positiveMarks: number
  negativeMarks: number
  correctCount: number
  incorrectCount: number
  unansweredCount: number
} {
  let positiveMarks = 0
  let negativeMarks = 0
  let correctCount = 0
  let incorrectCount = 0
  let unansweredCount = 0

  for (const question of questions) {
    const outcome = getCompetitiveReviewQuestionOutcome(question)
    if (outcome === "correct") {
      correctCount += 1
      positiveMarks += question.marks
    } else if (outcome === "incorrect") {
      incorrectCount += 1
      negativeMarks += question.negative_marks ?? 0
    } else {
      unansweredCount += 1
    }
  }

  return {
    positiveMarks: Number(positiveMarks.toFixed(2)),
    negativeMarks: Number(negativeMarks.toFixed(2)),
    correctCount,
    incorrectCount,
    unansweredCount,
  }
}

export function mapResultsError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  notFound?: boolean
  forbidden?: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.status === 404 || normalized.code === "STUDENT_EXAM_RESULT_NOT_FOUND") {
    return {
      title: "Result unavailable",
      message:
        "This examination result is not published or available for your current enrollment yet.",
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Access unavailable",
      message:
        "You do not have permission to view examination results for the selected institute.",
      retryable: false,
      forbidden: true,
    }
  }

  return {
    title: "Unable to load examination results",
    message:
      normalized.message ||
      "Something went wrong while fetching your examination results. Please try again.",
    retryable: true,
  }
}

export function mapReviewAccessError(error: unknown): {
  title: string
  message: string
  locked: boolean
  retryable: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.code === "STUDENT_EXAM_REVIEW_NOT_AVAILABLE" || normalized.status === 403 || normalized.status === 409) {
    return {
      title: "Answer review is not available yet",
      message:
        normalized.status === 409
          ? "Answer review becomes available only after the attempt is finalized."
          : "Detailed answer review and explanations will be available once the examination closes and your institute permits review.",
      locked: true,
      retryable: false,
    }
  }

  if (normalized.status === 404) {
    return {
      title: "Review not found",
      message:
        "No reviewable attempt could be found for this examination under your account.",
      locked: true,
      retryable: false,
    }
  }

  return {
    title: "Unable to load answer review",
    message:
      normalized.message ||
      "Something went wrong while loading answer review. Please try again.",
    locked: false,
    retryable: true,
  }
}
