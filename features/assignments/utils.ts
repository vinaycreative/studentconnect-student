import { normalizeHttpError } from "@/lib/http"
import {
  formatInstituteDate,
  formatInstituteDateTime,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import type { AcademicFileSummary } from "@/features/materials/types"
import type {
  AcademicAssignment,
  AssignmentFileSummary,
  AssignmentGroupTab,
  AssignmentStatusFilter,
  AssignmentSubmissionMode,
  AssignmentSubmissionSummary,
  EnrollmentSubmissionStatus,
  SubmissionAttachmentRef,
} from "@/features/assignments/types"

export { formatInstituteDate, formatInstituteDateTime, resolveSafeTimeZone }

/** Exact limits enforced by backend `academic-files.service.ts` and `student-assignments.routes.ts`. */
export const MAX_ASSIGNMENT_FILE_BYTES = 20 * 1024 * 1024 // 20 MiB
export const MAX_ASSIGNMENT_ATTACHMENTS = 20
export const MAX_ASSIGNMENT_TEXT_LENGTH = 20_000
export const MAX_ASSIGNMENT_FILENAME_LENGTH = 200

export const ALLOWED_ASSIGNMENT_MIME_TYPES = new Set<string>([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/zip",
])

export const EXTENSION_TO_MIME_MAP: Readonly<Record<string, string>> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  txt: "text/plain",
  csv: "text/csv",
  zip: "application/zip",
}

export const SUPPORTED_FORMATS_LABEL =
  "PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, PNG, JPEG, WebP, TXT, CSV, ZIP"

export const FILE_INPUT_ACCEPT_ATTR =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt,.csv,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/png,image/jpeg,image/webp,text/plain,text/csv,application/zip"

export const ASSIGNMENT_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: AssignmentStatusFilter
  label: string
}> = [
  { value: "not_submitted", label: "Pending" },
  { value: "submitted", label: "Submitted" },
  { value: "returned", label: "Returned" },
  { value: "evaluated", label: "Evaluated" },
  { value: "late", label: "Late" },
]

export const ASSIGNMENT_GROUP_TABS: ReadonlyArray<{
  id: AssignmentGroupTab
  label: string
}> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "submitted", label: "Submitted" },
  { id: "evaluated", label: "Evaluated" },
  { id: "overdue", label: "Overdue" },
]

export function inferMimeTypeFromFileName(fileName: string): string {
  const ext = fileName.trim().toLowerCase().split(".").pop() ?? ""
  return EXTENSION_TO_MIME_MAP[ext] ?? "application/octet-stream"
}

export function resolveUploadMimeType(file: File): string {
  const declared = file.type.trim().toLowerCase()
  if (declared && ALLOWED_ASSIGNMENT_MIME_TYPES.has(declared)) {
    return declared
  }
  return inferMimeTypeFromFileName(file.name)
}

export function sanitizeAssignmentFileName(rawName: string): string {
  return rawName.normalize("NFC").trim()
}

export function validateAssignmentFile(
  file: File
): { valid: true; normalizedName: string; mimeType: string } | { valid: false; reason: string } {
  const normalizedName = sanitizeAssignmentFileName(file.name)
  if (!normalizedName) {
    return { valid: false, reason: "File must have a valid name." }
  }
  if (normalizedName.length > MAX_ASSIGNMENT_FILENAME_LENGTH) {
    return {
      valid: false,
      reason: `Filename must be ${MAX_ASSIGNMENT_FILENAME_LENGTH} characters or fewer.`,
    }
  }
  if (/[\\/\r\n\0]/.test(normalizedName)) {
    return {
      valid: false,
      reason: "Filename contains unsupported path or control characters.",
    }
  }
  if (file.size <= 0) {
    return { valid: false, reason: "Empty files cannot be uploaded." }
  }
  if (file.size > MAX_ASSIGNMENT_FILE_BYTES) {
    return {
      valid: false,
      reason: "File exceeds the maximum allowed size of 20 MiB.",
    }
  }

  const mimeType = resolveUploadMimeType(file)
  if (!ALLOWED_ASSIGNMENT_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      reason: `Unsupported file format. Supported: ${SUPPORTED_FORMATS_LABEL}.`,
    }
  }

  return { valid: true, normalizedName, mimeType }
}

/** Adapts assignment attachment `{ id, name, mime_type, size_bytes }` to shared `AcademicFileSummary`. */
export function toAcademicFileSummaryFromAssignment(
  file: AssignmentFileSummary
): AcademicFileSummary {
  return {
    id: file.id,
    file_name: file.name,
    mime_type: file.mime_type,
    size_bytes: file.size_bytes,
  }
}

/**
 * Adapts submission attachment `{ file_id, name }` to shared `AcademicFileSummary`.
 * The backend submission detail payload omits `mime_type` and `size_bytes`, so we infer
 * MIME type from the filename extension for preview/icon rendering and pass `-1` as
 * unknown size (which `formatFileSize` renders as `"Size unknown"`).
 */
export function toAcademicFileSummaryFromSubmission(
  file: SubmissionAttachmentRef
): AcademicFileSummary {
  return {
    id: file.file_id,
    file_name: file.name,
    mime_type: inferMimeTypeFromFileName(file.name),
    size_bytes: -1,
  }
}

export function isAssignmentPastDue(
  dueAt: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!dueAt) {
    return false
  }
  const dueMs = Date.parse(dueAt)
  if (Number.isNaN(dueMs)) {
    return false
  }
  return dueMs < nowMs
}

export function formatDeadlineRelative(
  dueAt: string | null | undefined,
  nowMs: number = Date.now()
): { label: string; isOverdue: boolean; isUrgent: boolean } | null {
  if (!dueAt) {
    return null
  }
  const dueMs = Date.parse(dueAt)
  if (Number.isNaN(dueMs)) {
    return null
  }

  const diffMs = dueMs - nowMs
  const absMs = Math.abs(diffMs)
  const minutes = Math.floor(absMs / 60_000)
  const hours = Math.floor(absMs / 3_600_000)
  const days = Math.floor(absMs / 86_400_000)

  if (diffMs < 0) {
    if (days >= 1) {
      return {
        label: `Overdue by ${days} ${days === 1 ? "day" : "days"}`,
        isOverdue: true,
        isUrgent: true,
      }
    }
    if (hours >= 1) {
      return {
        label: `Overdue by ${hours} ${hours === 1 ? "hr" : "hrs"}`,
        isOverdue: true,
        isUrgent: true,
      }
    }
    return {
      label:
        minutes <= 1 ? "Just passed deadline" : `Overdue by ${minutes} min`,
      isOverdue: true,
      isUrgent: true,
    }
  }

  if (days >= 2) {
    return {
      label: `Due in ${days} days`,
      isOverdue: false,
      isUrgent: days <= 2,
    }
  }
  if (days === 1) {
    return { label: "Due tomorrow", isOverdue: false, isUrgent: true }
  }
  if (hours >= 1) {
    return {
      label: `Due in ${hours} ${hours === 1 ? "hr" : "hrs"}`,
      isOverdue: false,
      isUrgent: true,
    }
  }
  return {
    label: minutes <= 1 ? "Due in < 1 min" : `Due in ${minutes} min`,
    isOverdue: false,
    isUrgent: true,
  }
}

export type AssignmentBadgeMeta = {
  label: string
  variant: "default" | "success" | "warning" | "error" | "info" | "secondary"
}

export function getSubmissionStatusMeta(
  status: string,
  options?: { isOverdue?: boolean; isClosed?: boolean }
): AssignmentBadgeMeta {
  switch (status) {
    case "evaluated":
      return { label: "Evaluated", variant: "info" }
    case "submitted":
      return { label: "Submitted", variant: "success" }
    case "returned":
      return { label: "Returned", variant: "warning" }
    case "not_submitted":
      if (options?.isClosed) {
        return { label: "Closed", variant: "secondary" }
      }
      if (options?.isOverdue) {
        return { label: "Overdue", variant: "error" }
      }
      return { label: "Pending", variant: "warning" }
    case "multiple":
      return { label: "Multiple", variant: "secondary" }
    default:
      return {
        label: status.replace(/_/g, " "),
        variant: "secondary",
      }
  }
}

export function getSubmissionModeMeta(mode: AssignmentSubmissionMode): {
  label: string
  description: string
  variant: "default" | "info" | "secondary"
} {
  switch (mode) {
    case "online":
      return {
        label: "Online submission",
        description: "Submit text and/or private file attachments in this portal.",
        variant: "info",
      }
    case "either":
      return {
        label: "Online or offline",
        description:
          "You can submit online through this portal or offline as instructed by faculty.",
        variant: "default",
      }
    case "offline":
      return {
        label: "Offline only",
        description:
          "This assignment must be submitted in person. Online uploads are disabled.",
        variant: "secondary",
      }
  }
}

export function isAssignmentOverdue(
  assignment: AcademicAssignment,
  nowMs: number = Date.now()
): boolean {
  if (!isAssignmentPastDue(assignment.due_at, nowMs)) {
    return false
  }
  const statuses = assignment.submission_statuses
  if (statuses.length === 0) {
    return assignment.submission_status === "not_submitted"
  }
  return statuses.some(
    (entry) => entry.status === "not_submitted" || entry.status === "returned"
  )
}

export function assignmentMatchesGroupTab(
  assignment: AcademicAssignment,
  tab: AssignmentGroupTab,
  nowMs: number = Date.now()
): boolean {
  if (tab === "all") {
    return true
  }

  const statuses = assignment.submission_statuses
  const statusValues =
    statuses.length > 0
      ? statuses.map((entry) => entry.status)
      : [assignment.submission_status]

  switch (tab) {
    case "pending":
      return statusValues.some(
        (status) => status === "not_submitted" || status === "returned"
      )
    case "submitted":
      return statusValues.some((status) => status === "submitted")
    case "evaluated":
      return statusValues.some((status) => status === "evaluated")
    case "overdue":
      return isAssignmentOverdue(assignment, nowMs)
  }
}

export function getPrimarySubmissionForEnrollment(
  assignment: AcademicAssignment,
  enrollmentId: string
): AssignmentSubmissionSummary | null {
  return (
    assignment.submissions.find(
      (submission) => submission.enrollment_id === enrollmentId
    ) ?? null
  )
}

export function getEnrollmentStatusEntry(
  assignment: AcademicAssignment,
  enrollmentId: string
): EnrollmentSubmissionStatus | null {
  return (
    assignment.submission_statuses.find(
      (entry) => entry.enrollment_id === enrollmentId
    ) ?? null
  )
}

export type SubmissionEligibility = {
  canSubmit: boolean
  isResubmission: boolean
  isLocked: boolean
  reason: string | null
  title: string | null
}

/**
 * Authoritative client-side reflection of backend submission eligibility rules
 * from `student-assignments.routes.ts`. The backend always re-validates on write.
 */
export function getSubmissionEligibility(
  assignment: AcademicAssignment,
  enrollmentStatus?: string | null
): SubmissionEligibility {
  if (assignment.status !== "published") {
    return {
      canSubmit: false,
      isResubmission: false,
      isLocked: true,
      title: "Assignment closed",
      reason:
        "This assignment is closed and no longer accepts online submissions or file uploads.",
    }
  }

  if (assignment.submission_mode === "offline") {
    return {
      canSubmit: false,
      isResubmission: false,
      isLocked: true,
      title: "Offline submission required",
      reason:
        "This assignment is configured for offline submission only. Follow your faculty's in-person instructions.",
    }
  }

  if (enrollmentStatus === "returned") {
    return {
      canSubmit: true,
      isResubmission: true,
      isLocked: false,
      title: null,
      reason: null,
    }
  }

  if (enrollmentStatus === "submitted") {
    return {
      canSubmit: false,
      isResubmission: false,
      isLocked: true,
      title: "Submission locked",
      reason:
        "Your work has been submitted and is locked for review. Resubmission is only available if faculty returns it.",
    }
  }

  if (enrollmentStatus === "evaluated") {
    return {
      canSubmit: false,
      isResubmission: false,
      isLocked: true,
      title: "Assignment evaluated",
      reason:
        "This submission has been evaluated and is finalized. Further edits or uploads are not permitted.",
    }
  }

  return {
    canSubmit: true,
    isResubmission: false,
    isLocked: false,
    title: null,
    reason: null,
  }
}

export function isSubmissionEvaluated(
  submission: Pick<AssignmentSubmissionSummary, "status" | "evaluated_at">
): boolean {
  return submission.status === "evaluated" || submission.evaluated_at !== null
}

/**
 * Formats marks strictly distinguishing `null` (unevaluated) from numeric `0`.
 */
export function formatMarksScore(
  marksObtained: number | null | undefined,
  maxMarks: number | null | undefined
): string {
  if (marksObtained === null || marksObtained === undefined) {
    return "Not evaluated"
  }
  const obtainedLabel = Number.isInteger(marksObtained)
    ? String(marksObtained)
    : marksObtained.toFixed(1).replace(/\.0$/, "")
  if (maxMarks === null || maxMarks === undefined) {
    return `${obtainedLabel} marks`
  }
  const maxLabel = Number.isInteger(maxMarks)
    ? String(maxMarks)
    : maxMarks.toFixed(1).replace(/\.0$/, "")
  return `${obtainedLabel} / ${maxLabel}`
}

export function getFacultySummary(assignment: AcademicAssignment): string | null {
  if (assignment.faculty.length > 0) {
    const names = assignment.faculty
      .map((member) => member.name.trim())
      .filter(Boolean)
    if (names.length === 1) {
      return names[0]!
    }
    if (names.length > 1) {
      return `${names[0]} +${names.length - 1}`
    }
  }
  const authorName = assignment.author?.name?.trim()
  return authorName || null
}

export function deduplicateAssignments(
  assignments: AcademicAssignment[]
): AcademicAssignment[] {
  const seen = new Set<string>()
  const unique: AcademicAssignment[] = []
  for (const item of assignments) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      unique.push(item)
    }
  }
  return unique
}

export function mapAssignmentError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  notFound?: boolean
  forbidden?: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.code === "SUBSCRIPTION_READ_ONLY") {
    return {
      title: "Limited access",
      message:
        "Assignment submission is temporarily unavailable. Please contact your institute for assistance.",
      retryable: false,
      forbidden: true,
    }
  }

  if (normalized.status === 404) {
    return {
      title: "Assignment unavailable",
      message:
        "This assignment could not be found. It may be unpublished, unavailable for your enrollment, or outside your current institute access.",
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Academic access unavailable",
      message:
        "You do not currently have access to assignments for the selected institute.",
      retryable: false,
      forbidden: true,
    }
  }

  if (normalized.status === 400 && normalized.code === "VALIDATION_ERROR") {
    return {
      title: "Invalid request",
      message:
        normalized.message ||
        "One or more filters or inputs were invalid. Please review and try again.",
      retryable: false,
    }
  }

  if (normalized.code === "RATE_LIMIT_EXCEEDED") {
    return {
      title: "Too many requests",
      message: "Please wait a moment before refreshing assignments.",
      retryable: true,
    }
  }

  return {
    title: "Unable to load assignments",
    message:
      "Something went wrong while fetching assignments. Please try again.",
    retryable: true,
  }
}

export function mapSubmissionError(error: unknown): {
  title: string
  message: string
  isLocked: boolean
  retryable: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.code === "SUBSCRIPTION_READ_ONLY") {
    return {
      title: "Limited access",
      message:
        "Assignment submission is temporarily unavailable. Please contact your institute for assistance.",
      isLocked: true,
      retryable: false,
    }
  }

  switch (normalized.code) {
    case "SUBMISSION_LOCKED":
      return {
        title: "Submission locked",
        message:
          "This assignment has already been submitted or evaluated and can no longer be changed.",
        isLocked: true,
        retryable: false,
      }
    case "FILE_TYPE_NOT_ALLOWED":
      return {
        title: "Unsupported file type",
        message: `This file format is not permitted. Supported formats: ${SUPPORTED_FORMATS_LABEL}.`,
        isLocked: false,
        retryable: false,
      }
    case "FILE_CONTENT_TYPE_MISMATCH":
      return {
        title: "File content mismatch",
        message:
          "The uploaded file's contents do not match its declared type. Please verify the file and try again.",
        isLocked: false,
        retryable: false,
      }
    case "FILE_SIZE_INVALID":
      return {
        title: "Invalid file size",
        message: "Files must be between 1 byte and 20 MiB.",
        isLocked: false,
        retryable: false,
      }
    case "INVALID_FILE_NAME":
      return {
        title: "Invalid filename",
        message:
          "Rename the file so it is under 200 characters and contains no slash characters.",
        isLocked: false,
        retryable: false,
      }
    case "FILE_BODY_REQUIRED":
      return {
        title: "Upload failed",
        message: "The file data could not be read. Please select the file again.",
        isLocked: false,
        retryable: true,
      }
    case "ACADEMIC_FILE_UPLOAD_FAILED":
      return {
        title: "Storage upload failed",
        message:
          "We could not store your file right now. Please retry the upload.",
        isLocked: false,
        retryable: true,
      }
    case "STUDENT_ASSIGNMENT_NOT_FOUND":
      return {
        title: "Submission unavailable",
        message:
          "This assignment is closed, offline-only, or no longer eligible for your enrollment.",
        isLocked: true,
        retryable: false,
      }
    case "STUDENT_ENROLLMENT_NOT_FOUND":
      return {
        title: "Enrollment ineligible",
        message:
          "The selected enrollment is not eligible to submit this assignment.",
        isLocked: true,
        retryable: false,
      }
    default:
      if (normalized.status === 409) {
        return {
          title: "Submission cannot be updated",
          message:
            normalized.message ||
            "This assignment's status changed and no longer accepts updates.",
          isLocked: true,
          retryable: false,
        }
      }
      if (normalized.status === 413) {
        return {
          title: "File too large",
          message: "Each file must be 20 MiB or smaller.",
          isLocked: false,
          retryable: false,
        }
      }
      if (normalized.status === 415) {
        return {
          title: "Unsupported file format",
          message:
            normalized.message ||
            `Supported formats: ${SUPPORTED_FORMATS_LABEL}.`,
          isLocked: false,
          retryable: false,
        }
      }
      if (normalized.status === 403) {
        return {
          title: "Access restricted",
          message:
            "Your current institute profile or entitlement does not permit submitting assignments.",
          isLocked: true,
          retryable: false,
        }
      }
      if (normalized.status === 400) {
        return {
          title: "Validation error",
          message:
            normalized.message ||
            "Please review your submission text and attachments before retrying.",
          isLocked: false,
          retryable: false,
        }
      }
      return {
        title: "Submission failed",
        message:
          normalized.message ||
          "We could not complete your request right now. Your entered content has been preserved.",
        isLocked: false,
        retryable: true,
      }
  }
}
