import { normalizeHttpError } from "@/lib/http"
import {
  formatDateRange,
  formatInstituteDate,
  formatInstituteDateTime,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import type {
  ExamAvailabilityStatus,
  ExaminationType,
  ExamStatusMeta,
  ExamTabCounts,
  ExamTabId,
  StudentExam,
} from "@/features/exams/types"

export {
  formatDateRange,
  formatInstituteDate,
  formatInstituteDateTime,
  resolveSafeTimeZone,
}

export const EXAM_TABS: ReadonlyArray<{ id: ExamTabId; label: string }> = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "available", label: "Available" },
  { id: "completed", label: "Completed" },
  { id: "closed", label: "Closed" },
]

export const EXAM_TYPE_FILTER_OPTIONS: ReadonlyArray<{
  value: ExaminationType
  label: string
}> = [
  { value: "online_competitive", label: "Online Exams" },
  { value: "offline", label: "Offline Exams" },
]

export const EXAM_PAGE_SIZE = 20

/**
 * Formats an ISO timestamp into a localized clock time (e.g., `10:00 AM`)
 * using the institute's authoritative timezone.
 */
export function formatInstituteTime(
  value: string | null | undefined,
  timeZone: string
): string | null {
  if (!value) {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: resolveSafeTimeZone(timeZone),
  })
    .format(date)
    .replace(/\bam\b/i, "AM")
    .replace(/\bpm\b/i, "PM")
}

/**
 * Formats an exam start/end date-time window in the institute timezone.
 */
export function formatExamTimeRange(
  startAt: string | null | undefined,
  endAt: string | null | undefined,
  timeZone: string
): string | null {
  const startLabel = formatInstituteTime(startAt, timeZone)
  const endLabel = formatInstituteTime(endAt, timeZone)

  if (startLabel && endLabel) {
    return `${startLabel} – ${endLabel}`
  }
  return startLabel ?? endLabel ?? null
}

/**
 * Formats an exam date display using authoritative scheduled timestamp when
 * available, otherwise the institute-local `YYYY-MM-DD` range.
 */
export function formatExamScheduleDate(
  exam: Pick<
    StudentExam,
    "start_date" | "end_date" | "scheduled_start_at" | "scheduled_end_at"
  >,
  timeZone: string
): string {
  if (exam.start_date && exam.end_date && exam.start_date !== exam.end_date) {
    return formatDateRange(exam.start_date, exam.end_date, timeZone)
  }
  return (
    formatInstituteDate(exam.start_date, timeZone) ??
    formatInstituteDate(exam.scheduled_start_at, timeZone) ??
    exam.start_date
  )
}

/**
 * Resolves display duration from exam-level duration or sum of paper durations
 * for multi-paper offline exams. Returns `null` when unavailable.
 */
export function getExamDurationMinutes(exam: StudentExam): number | null {
  if (typeof exam.duration_minutes === "number" && exam.duration_minutes > 0) {
    return exam.duration_minutes
  }
  if (exam.delivery_mode === "offline" && exam.papers.length > 0) {
    const paperDurations = exam.papers
      .map((paper) => paper.duration_minutes)
      .filter((value): value is number => typeof value === "number" && value > 0)
    if (paperDurations.length === 1) {
      return paperDurations[0]!
    }
    if (paperDurations.length > 1) {
      return paperDurations.reduce((sum, minutes) => sum + minutes, 0)
    }
  }
  return null
}

export function formatDurationLabel(
  minutes: number | null | undefined,
  options?: { compact?: boolean }
): string | null {
  if (minutes === null || minutes === undefined || minutes <= 0) {
    return null
  }
  return options?.compact ? `${minutes} min` : `${minutes} ${minutes === 1 ? "minute" : "minutes"}`
}

export function formatMarksNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—"
  }
  return Number.isInteger(value)
    ? String(value)
    : Number(value.toFixed(2)).toString()
}

export function formatExamCategoryLabel(examType: string): string {
  switch (examType) {
    case "unit_test":
      return "Unit Test"
    case "monthly_test":
      return "Monthly Test"
    case "mock_test":
      return "Mock Test"
    case "midterm":
      return "Mid Term"
    case "final":
      return "Final Exam"
    case "other":
      return "Other"
    default:
      return examType
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
  }
}

export function getExaminationTypeBadgeMeta(
  examinationType: ExaminationType,
  options?: { verbose?: boolean }
): { label: string; shortLabel: string; isOnline: boolean } {
  if (examinationType === "online_competitive") {
    return {
      label: options?.verbose ? "Online Exam" : "Online",
      shortLabel: "Online",
      isOnline: true,
    }
  }
  return {
    label: options?.verbose ? "Offline Exam" : "Offline",
    shortLabel: "Offline",
    isOnline: false,
  }
}

export function getExamAvailabilityMeta(
  status: ExamAvailabilityStatus
): ExamStatusMeta {
  switch (status) {
    case "upcoming":
      return { label: "Upcoming", variant: "info" }
    case "available":
      return { label: "Available", variant: "success" }
    case "in_progress":
      return { label: "In Progress", variant: "warning" }
    case "completed":
      return { label: "Completed", variant: "secondary" }
    case "missed":
      return { label: "Missed", variant: "error" }
    case "cancelled":
      return { label: "Cancelled", variant: "secondary" }
  }
}

export function getParticipationStatusMeta(status: string): ExamStatusMeta {
  switch (status) {
    case "eligible":
      return { label: "Eligible", variant: "info" }
    case "present":
    case "attended":
      return { label: "Attended", variant: "success" }
    case "absent":
      return { label: "Absent", variant: "error" }
    case "excused":
      return { label: "Excused", variant: "secondary" }
    case "pending":
      return { label: "Pending", variant: "warning" }
    case "partial":
      return { label: "Partial", variant: "warning" }
    case "multiple":
      return { label: "Multiple enrollments", variant: "default" }
    default:
      return {
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        variant: "secondary",
      }
  }
}

export function getAttemptStatusMeta(status: string): ExamStatusMeta {
  switch (status) {
    case "not_started":
      return { label: "Not started", variant: "secondary" }
    case "in_progress":
      return { label: "In progress", variant: "warning" }
    case "submitted":
    case "evaluated":
    case "completed":
    case "auto_submitted":
      return {
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        variant: "success",
      }
    default:
      return {
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        variant: "secondary",
      }
  }
}

export function examMatchesTab(exam: StudentExam, tab: ExamTabId): boolean {
  switch (tab) {
    case "all":
      return true
    case "upcoming":
      return exam.availability_status === "upcoming"
    case "available":
      return (
        exam.availability_status === "available" ||
        exam.availability_status === "in_progress"
      )
    case "completed":
      return exam.availability_status === "completed"
    case "closed":
      return (
        exam.availability_status === "missed" ||
        exam.availability_status === "cancelled"
      )
  }
}

export function getBackendStatusParamForTab(
  tab: ExamTabId
): ExamAvailabilityStatus | undefined {
  switch (tab) {
    case "upcoming":
      return "upcoming"
    case "completed":
      return "completed"
    default:
      // `available` groups `available` + `in_progress`, `closed` groups `missed` + `cancelled`
      return undefined
  }
}

export function computeExamTabCounts(exams: StudentExam[]): ExamTabCounts {
  const counts: ExamTabCounts = {
    all: exams.length,
    upcoming: 0,
    available: 0,
    completed: 0,
    closed: 0,
  }

  for (const exam of exams) {
    if (examMatchesTab(exam, "upcoming")) {
      counts.upcoming += 1
    }
    if (examMatchesTab(exam, "available")) {
      counts.available += 1
    }
    if (examMatchesTab(exam, "completed")) {
      counts.completed += 1
    }
    if (examMatchesTab(exam, "closed")) {
      counts.closed += 1
    }
  }

  return counts
}

export function formatCourseSubjectLine(exam: StudentExam): string {
  const primaryCourse = exam.courses[0]?.name ?? null
  const extraCourses = exam.courses.length > 1 ? ` +${exam.courses.length - 1}` : ""
  const courseLabel = primaryCourse ? `${primaryCourse}${extraCourses}` : null

  const primarySubject = exam.subjects[0]?.name ?? null
  const extraSubjects = exam.subjects.length > 1 ? ` +${exam.subjects.length - 1}` : ""
  const subjectLabel = primarySubject ? `${primarySubject}${extraSubjects}` : null

  const parts = [courseLabel, subjectLabel].filter(Boolean)
  return parts.length > 0 ? parts.join(" • ") : formatExamCategoryLabel(exam.exam_type)
}

/**
 * Computes human-readable countdown string relative to an authoritative
 * server timestamp (`scheduled_start_at` or `scheduled_end_at`).
 */
export function formatCountdownParts(
  targetIso: string | null | undefined,
  nowMs: number
): { label: string; expired: boolean } | null {
  if (!targetIso) {
    return null
  }
  const targetMs = Date.parse(targetIso)
  if (Number.isNaN(targetMs)) {
    return null
  }
  const diffMs = targetMs - nowMs
  if (diffMs <= 0) {
    return { label: "Starting now", expired: true }
  }

  const totalSeconds = Math.floor(diffMs / 1000)
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60

  if (days > 0) {
    return { label: `${days}d ${hours}h ${minutes}m`, expired: false }
  }
  if (hours > 0) {
    return { label: `${hours}h ${minutes}m`, expired: false }
  }
  if (minutes > 0) {
    return { label: `${minutes}m ${seconds}s`, expired: false }
  }
  return { label: `${seconds}s`, expired: false }
}

/**
 * Formats attempt limit strictly from backend `maximum_attempts_per_enrollment`.
 */
export function formatAttemptLimitLabel(
  maxAttempts: number | null | undefined
): string {
  if (maxAttempts === null || maxAttempts === undefined) {
    return "Unlimited attempts"
  }
  if (maxAttempts === 1) {
    return "Single attempt only"
  }
  return `Up to ${maxAttempts} attempts per enrollment`
}

/**
 * Navigation integration point descriptor for the competitive examination
 * attempt interface (`/exams/:examId/attempt`).
 */
export function getCompetitiveAttemptIntegrationPoint(exam: StudentExam): {
  futureAttemptPath: string
  eligibleForFutureAttempt: boolean
  isInProgress: boolean
  reason: string
} {
  const futureAttemptPath = `/exams/${encodeURIComponent(exam.id)}/attempt`

  if (exam.examination_type !== "online_competitive") {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: false,
      isInProgress: false,
      reason: "Offline examinations do not support online attempts.",
    }
  }

  if (exam.attempt_availability.status === "in_progress") {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: exam.attempt_availability.available,
      isInProgress: true,
      reason:
        "You have an active attempt in progress. Resume now to continue before the deadline.",
    }
  }

  if (exam.availability_status === "upcoming") {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: false,
      isInProgress: false,
      reason: "You will be able to start the exam when it becomes available.",
    }
  }

  if (exam.attempt_availability.available) {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: true,
      isInProgress: false,
      reason:
        "This examination is open. Review the instructions and marking scheme before starting your attempt.",
    }
  }

  if (
    exam.attempt_availability.maximum_attempts_per_enrollment !== null &&
    exam.attempt_availability.attempts_remaining === 0
  ) {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: false,
      isInProgress: false,
      reason: "You have used all permitted attempts for this examination.",
    }
  }

  if (exam.availability_status === "completed") {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: false,
      isInProgress: false,
      reason: "This examination has concluded.",
    }
  }

  if (exam.availability_status === "cancelled") {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: false,
      isInProgress: false,
      reason: "This examination has been cancelled by your institute.",
    }
  }

  if (exam.availability_status === "missed") {
    return {
      futureAttemptPath,
      eligibleForFutureAttempt: false,
      isInProgress: false,
      reason: "The availability window for this examination has closed.",
    }
  }

  return {
    futureAttemptPath,
    eligibleForFutureAttempt: false,
    isInProgress: false,
    reason: "This examination is not currently accepting online attempts.",
  }
}

export function mapExamError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  notFound?: boolean
  forbidden?: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.status === 404) {
    return {
      title: "Examination unavailable",
      message:
        "This examination could not be found. It may be unpublished, unavailable for your enrollment, or outside your current institute access.",
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Academic access unavailable",
      message:
        "You do not currently have access to examinations for the selected institute.",
      retryable: false,
      forbidden: true,
    }
  }

  if (normalized.status === 400 && normalized.code === "VALIDATION_ERROR") {
    return {
      title: "Invalid filter or request",
      message:
        normalized.message ||
        "One or more examination filters were invalid. Please reset and try again.",
      retryable: false,
    }
  }

  if (normalized.code === "RATE_LIMIT_EXCEEDED") {
    return {
      title: "Too many requests",
      message: "Please wait a moment before refreshing examinations.",
      retryable: true,
    }
  }

  return {
    title: "Unable to load examinations",
    message:
      "Something went wrong while fetching your examinations. Please try again.",
    retryable: true,
  }
}
