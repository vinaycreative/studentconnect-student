import { normalizeHttpError } from "@/lib/http"
import type {
  CompetitiveAttempt,
  CompetitiveAttemptPayload,
} from "@/features/exams/types"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value)
}

export function isAttemptActive(attempt: Pick<CompetitiveAttempt, "status">): boolean {
  return attempt.status === "in_progress"
}

export function isAttemptExpired(attempt: Pick<CompetitiveAttempt, "status">): boolean {
  return attempt.status === "expired"
}

export function isAttemptInvalidated(attempt: Pick<CompetitiveAttempt, "status">): boolean {
  return attempt.status === "invalidated"
}

export function isAttemptFinalized(attempt: Pick<CompetitiveAttempt, "status">): boolean {
  return (
    attempt.status === "evaluated" ||
    attempt.status === "submitted" ||
    attempt.status === "expired" ||
    attempt.status === "invalidated"
  )
}

export function isMultipleChoiceQuestion(type: string): boolean {
  return type === "multiple_choice"
}

export function getQuestionTypeLabel(type: string): string {
  if (type === "multiple_choice") {
    return "MCQ (Multiple Correct)"
  }
  return "MCQ (Single Correct)"
}

export function getOptionLetter(index: number): string {
  if (index >= 0 && index < 26) {
    return String.fromCharCode(65 + index)
  }
  return String(index + 1)
}

export function extractSafeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  if (trimmed.startsWith("/")) {
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export type ExtractedRichContent = {
  text: string
  imageUrls: string[]
}

/**
 * Safely extracts plain text and validated image URLs from backend question
 * or option `content` JSON objects without ever rendering raw HTML.
 */
export function extractContentParts(
  content: Record<string, unknown> | null | undefined
): ExtractedRichContent {
  if (!content || typeof content !== "object") {
    return { text: "", imageUrls: [] }
  }

  const textCandidates = [
    content.text,
    content.prompt,
    content.question,
    content.label,
    content.title,
    content.body,
  ]

  let text = ""
  for (const candidate of textCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      text = candidate.trim()
      break
    }
  }

  const imageSet = new Set<string>()
  const pushUrl = (raw: unknown) => {
    const safe = extractSafeImageUrl(raw)
    if (safe) {
      imageSet.add(safe)
    }
  }

  pushUrl(content.image_url)
  pushUrl(content.imageUrl)
  pushUrl(content.image)

  if (Array.isArray(content.images)) {
    for (const item of content.images) {
      if (typeof item === "string") {
        pushUrl(item)
      } else if (item && typeof item === "object") {
        const record = item as Record<string, unknown>
        pushUrl(record.url ?? record.image_url ?? record.src)
      }
    }
  }

  if (Array.isArray(content.media)) {
    for (const item of content.media) {
      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>
        const type =
          typeof record.type === "string" ? record.type.toLowerCase() : ""
        if (!type || type.includes("image")) {
          pushUrl(record.url ?? record.src)
        }
      }
    }
  }

  return { text, imageUrls: [...imageSet] }
}

export function areOptionSetsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false
  }
  const setA = new Set(a)
  for (const id of b) {
    if (!setA.has(id)) {
      return false
    }
  }
  return true
}

/**
 * Computes authoritative remaining seconds using the server deadline and the
 * clock offset captured when the payload arrived.
 */
export function computeRemainingSeconds(
  payload: Pick<
    CompetitiveAttemptPayload,
    "attempt" | "serverClockOffsetMs" | "receivedAtMs"
  > | null,
  localNowMs: number
): number {
  if (!payload || !isAttemptActive(payload.attempt)) {
    return 0
  }

  if (payload.attempt.deadline_at) {
    const deadlineMs = Date.parse(payload.attempt.deadline_at)
    if (!Number.isNaN(deadlineMs)) {
      const estimatedServerNowMs = localNowMs + payload.serverClockOffsetMs
      return Math.max(0, Math.floor((deadlineMs - estimatedServerNowMs) / 1000))
    }
  }

  const elapsedSeconds = Math.max(
    0,
    Math.floor((localNowMs - payload.receivedAtMs) / 1000)
  )
  return Math.max(0, payload.attempt.remaining_seconds - elapsedSeconds)
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":")
}

export type TimerUrgency = "normal" | "warning" | "critical" | "expired"

export function getTimerUrgency(remainingSeconds: number): TimerUrgency {
  if (remainingSeconds <= 0) {
    return "expired"
  }
  if (remainingSeconds <= 60) {
    return "critical"
  }
  if (remainingSeconds <= 300) {
    return "warning"
  }
  return "normal"
}

export function formatRelativeSavedTime(
  savedAtIso: string | null | undefined,
  nowMs: number
): string {
  if (!savedAtIso) {
    return "saved"
  }
  const savedMs = Date.parse(savedAtIso)
  if (Number.isNaN(savedMs)) {
    return "saved"
  }
  const diffSeconds = Math.max(0, Math.floor((nowMs - savedMs) / 1000))
  if (diffSeconds < 10) {
    return "just now"
  }
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`
  }
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`
  }
  return "earlier"
}

export function getFinalizedAttemptStatusLabel(status: string): string {
  switch (status) {
    case "evaluated":
    case "submitted":
      return "Completed"
    case "expired":
      return "Expired"
    case "invalidated":
      return "Invalidated"
    case "in_progress":
      return "In Progress"
    default:
      return status
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
  }
}

export type MappedAttemptError = {
  title: string
  message: string
  code?: string
  retryable: boolean
  needsEnrollmentSelection?: boolean
  attemptExpired?: boolean
  attemptNotActive?: boolean
  versionConflict?: boolean
  notFound?: boolean
  limitReached?: boolean
  notEligible?: boolean
}

export function mapAttemptError(error: unknown): MappedAttemptError {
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

  if (code === "STUDENT_EXAM_ENROLLMENT_REQUIRED") {
    return {
      title: "Select an enrollment",
      message:
        "You have more than one eligible enrollment for this examination. Choose the enrollment you want to attempt under.",
      code,
      retryable: false,
      needsEnrollmentSelection: true,
    }
  }

  if (code === "STUDENT_EXAM_ATTEMPT_LIMIT_REACHED") {
    return {
      title: "Attempt limit reached",
      message:
        "You have already used all permitted attempts for this examination.",
      code,
      retryable: false,
      limitReached: true,
    }
  }

  if (code === "STUDENT_EXAM_NOT_ELIGIBLE") {
    return {
      title: "Not eligible for this examination",
      message:
        "Your current enrollment is not eligible to start this examination.",
      code,
      retryable: false,
      notEligible: true,
    }
  }

  if (code === "STUDENT_EXAM_NOT_AVAILABLE") {
    return {
      title: "Examination not available",
      message:
        "This examination is not currently accepting new attempts. Please check the schedule window and refresh.",
      code,
      retryable: false,
    }
  }

  if (code === "STUDENT_EXAM_ATTEMPT_EXPIRED") {
    return {
      title: "Attempt time expired",
      message:
        "The server deadline for this examination attempt has passed. Further answer changes are disabled.",
      code,
      retryable: false,
      attemptExpired: true,
    }
  }

  if (code === "STUDENT_EXAM_ANSWER_VERSION_CONFLICT") {
    return {
      title: "Answer updated in another session",
      message:
        "This question was modified elsewhere. We have synchronized the latest saved answer from the server.",
      code,
      retryable: false,
      versionConflict: true,
    }
  }

  if (code === "STUDENT_EXAM_ATTEMPT_NOT_ACTIVE") {
    return {
      title: "Attempt is no longer active",
      message:
        "This examination attempt has already been finalized and can no longer be edited.",
      code,
      retryable: false,
      attemptNotActive: true,
    }
  }

  if (code === "STUDENT_EXAM_ANSWER_INVALID") {
    return {
      title: "Invalid answer selection",
      message:
        "One or more selected options are invalid for this question type. Please review and try again.",
      code,
      retryable: false,
    }
  }

  if (
    code === "STUDENT_ATTEMPT_NOT_FOUND" ||
    code === "STUDENT_EXAM_NOT_FOUND" ||
    normalized.status === 404
  ) {
    return {
      title: "Attempt not found",
      message:
        "This examination attempt could not be found under your account and selected institute.",
      code,
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Access denied",
      message:
        "You do not have permission to access this examination attempt in the selected institute.",
      code,
      retryable: false,
      notEligible: true,
    }
  }

  if (normalized.status === null || normalized.code === "ERR_NETWORK" || normalized.code === "ECONNABORTED") {
    return {
      title: "Connection issue",
      message:
        "We could not reach the server. Your unsaved selection is kept on this page so you can retry once connected.",
      code,
      retryable: true,
    }
  }

  return {
    title: "Unable to process examination attempt",
    message:
      normalized.message ||
      "Something went wrong while communicating with the examination server. Please try again.",
    code,
    retryable: true,
  }
}

export function isNetworkError(error: unknown): boolean {
  const normalized = normalizeHttpError(error)
  return (
    normalized.status === null ||
    normalized.code === "ERR_NETWORK" ||
    normalized.code === "ECONNABORTED" ||
    normalized.code === "ETIMEDOUT"
  )
}
