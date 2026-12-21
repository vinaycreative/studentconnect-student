import { normalizeHttpError } from "@/lib/http"

export const DASHBOARD_PRACTICE_LIMIT = 4
export const DASHBOARD_NOTIFICATIONS_DISPLAY_LIMIT = 5
export const DASHBOARD_UPCOMING_LECTURES_PREVIEW = 4
export const DASHBOARD_INSTALLMENTS_PREVIEW = 4

const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/

export function resolveSafeTimeZone(timeZone?: string | null): string {
  if (!timeZone) {
    return "UTC"
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone })
    return timeZone
  } catch {
    return "UTC"
  }
}

function getInstituteHour(timeZone: string, date: Date): number {
  const safeTz = resolveSafeTimeZone(timeZone)
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    hour: "numeric",
    hour12: false,
  }).formatToParts(date)
  const rawHour = parts.find((part) => part.type === "hour")?.value
  const parsed = Number.parseInt(rawHour ?? "12", 10)
  return Number.isFinite(parsed) ? parsed % 24 : 12
}

export function getInstituteGreeting(
  timeZone: string,
  now: Date = new Date()
): string {
  const hour = getInstituteHour(timeZone, now)
  if (hour < 12) {
    return "Good morning"
  }
  if (hour < 17) {
    return "Good afternoon"
  }
  return "Good evening"
}

export function formatInstituteTodayLabel(
  timeZone: string,
  now: Date = new Date()
): string {
  const safeTz = resolveSafeTimeZone(timeZone)
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: safeTz,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(now)
}

export function formatInstituteDateTime(
  iso: string | null | undefined,
  timeZone: string
): string | null {
  if (!iso) {
    return null
  }
  const timestamp = Date.parse(iso)
  if (Number.isNaN(timestamp)) {
    return null
  }
  const safeTz = resolveSafeTimeZone(timeZone)
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: safeTz,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp))
}

export function formatInstituteTime(
  iso: string | null | undefined,
  timeZone: string
): string | null {
  if (!iso) {
    return null
  }
  const timestamp = Date.parse(iso)
  if (Number.isNaN(timestamp)) {
    return null
  }
  const safeTz = resolveSafeTimeZone(timeZone)
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: safeTz,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp))
}

export function formatLectureTimeRange(
  startsAt: string,
  endsAt: string,
  timeZone: string
): string {
  const startLabel = formatInstituteTime(startsAt, timeZone)
  const endLabel = formatInstituteTime(endsAt, timeZone)
  if (startLabel && endLabel) {
    return `${startLabel} – ${endLabel}`
  }
  return startLabel ?? endLabel ?? "Time TBD"
}

/**
 * Formats either a date-only `YYYY-MM-DD` string (without shifting across timezones)
 * or a full ISO datetime string in the institute's timezone.
 */
export function formatInstituteDate(
  iso: string | null | undefined,
  timeZone: string,
  options: { includeYear?: boolean; includeWeekday?: boolean } = {
    includeYear: true,
  }
): string | null {
  if (!iso) {
    return null
  }

  const dateOnlyMatch = ISO_DATE_ONLY_PATTERN.exec(iso)
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1])
    const month = Number(dateOnlyMatch[2]) - 1
    const day = Number(dateOnlyMatch[3])
    const utcDate = new Date(Date.UTC(year, month, day))
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "UTC",
      weekday: options.includeWeekday ? "short" : undefined,
      day: "numeric",
      month: "short",
      year: options.includeYear === false ? undefined : "numeric",
    }).format(utcDate)
  }

  const timestamp = Date.parse(iso)
  if (Number.isNaN(timestamp)) {
    return null
  }
  const safeTz = resolveSafeTimeZone(timeZone)
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: safeTz,
    weekday: options.includeWeekday ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: options.includeYear === false ? undefined : "numeric",
  }).format(new Date(timestamp))
}

export function formatDateRange(
  startDate: string,
  endDate: string,
  timeZone: string
): string {
  const start = formatInstituteDate(startDate, timeZone, { includeYear: false })
  const end = formatInstituteDate(endDate, timeZone, { includeYear: true })
  if (!start && !end) {
    return "Dates TBD"
  }
  if (startDate === endDate) {
    return end ?? start ?? "Dates TBD"
  }
  if (start && end) {
    return `${start} – ${end}`
  }
  return start ?? end ?? "Dates TBD"
}

export function formatPercentage(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—"
  }
  const rounded = Number.isInteger(value)
    ? value.toFixed(0)
    : value.toFixed(1)
  return `${rounded}%`
}

export function parseMoneyAmount(amount: string | null | undefined): number {
  if (amount === null || amount === undefined) {
    return 0
  }
  const parsed = Number(amount)
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatMoney(
  amount: string | null | undefined,
  currency: string | null | undefined
): string {
  if (amount === null || amount === undefined || amount.trim() === "") {
    return "—"
  }
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) {
    return "—"
  }

  if (currency && currency !== "MULTI" && CURRENCY_CODE_PATTERN.test(currency)) {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(numeric)
    } catch {
      // Fall through to plain numeric formatting
    }
  }

  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numeric)
}

export function formatPracticeStatus(status: string): {
  label: string
  variant: "info" | "warning" | "success" | "secondary"
} {
  switch (status) {
    case "in_progress":
      return { label: "In progress", variant: "warning" }
    case "completed":
      return { label: "Completed", variant: "success" }
    case "unattempted":
      return { label: "Ready", variant: "info" }
    default:
      return { label: status.replace(/_/g, " "), variant: "secondary" }
  }
}

export function formatLectureStatus(status: string): {
  label: string
  variant: "default" | "info" | "warning" | "success" | "error" | "secondary"
} {
  switch (status) {
    case "completed":
      return { label: "Completed", variant: "success" }
    case "in_progress":
      return { label: "Live", variant: "default" }
    case "scheduled":
      return { label: "Scheduled", variant: "info" }
    case "rescheduled":
      return { label: "Rescheduled", variant: "warning" }
    case "cancelled":
      return { label: "Cancelled", variant: "error" }
    default:
      return { label: status.replace(/_/g, " "), variant: "secondary" }
  }
}

export function formatAssignmentStatus(status: string): {
  label: string
  variant: "warning" | "info" | "secondary"
} {
  switch (status) {
    case "returned":
      return { label: "Returned", variant: "warning" }
    case "not_submitted":
      return { label: "Pending", variant: "info" }
    default:
      return { label: status.replace(/_/g, " "), variant: "secondary" }
  }
}

export function formatExamType(examType: string): string {
  switch (examType) {
    case "online_competitive":
      return "Online Exam"
    case "offline":
      return "Offline Exam"
    default:
      return examType.replace(/_/g, " ")
  }
}

export function formatExamStatus(status: string): {
  label: string
  variant: "default" | "info" | "warning" | "success" | "error" | "secondary"
} {
  switch (status) {
    case "scheduled":
      return { label: "Scheduled", variant: "info" }
    case "in_progress":
      return { label: "In progress", variant: "warning" }
    case "completed":
    case "published":
    case "evaluated":
      return { label: status.replace(/_/g, " "), variant: "success" }
    case "cancelled":
      return { label: "Cancelled", variant: "error" }
    default:
      return { label: status.replace(/_/g, " "), variant: "secondary" }
  }
}

export function formatResultStatus(status: string): {
  label: string
  variant: "success" | "error" | "warning" | "info" | "secondary"
} {
  switch (status.toLowerCase()) {
    case "pass":
    case "passed":
      return { label: "Pass", variant: "success" }
    case "fail":
    case "failed":
      return { label: "Fail", variant: "error" }
    case "absent":
      return { label: "Absent", variant: "warning" }
    case "published":
    case "evaluated":
      return { label: "Published", variant: "info" }
    default:
      return { label: status.replace(/_/g, " "), variant: "secondary" }
  }
}

export function getNotificationTypeMeta(notificationType: string): {
  label: string
  variant: "default" | "info" | "success" | "warning" | "error" | "secondary"
} {
  switch (notificationType) {
    case "practice_test_available":
      return { label: "Practice", variant: "info" }
    case "online_exam_published":
      return { label: "Online Exam", variant: "default" }
    case "exam_scheduled":
      return { label: "Exam Scheduled", variant: "warning" }
    case "results_published":
      return { label: "Results", variant: "success" }
    case "student_achievement_verified":
      return { label: "Achievement", variant: "success" }
    case "assignment_published":
    case "assignment_due":
      return { label: "Assignment", variant: "info" }
    case "assignment_returned":
      return { label: "Assignment Returned", variant: "warning" }
    case "assignment_evaluated":
      return { label: "Assignment Graded", variant: "success" }
    case "fee_due":
    case "fee_installment_due":
      return { label: "Fee Due", variant: "warning" }
    case "fee_overdue":
      return { label: "Fee Overdue", variant: "error" }
    case "payment_recorded":
    case "receipt_issued":
      return { label: "Payment", variant: "success" }
    case "lecture_cancelled":
      return { label: "Lecture Cancelled", variant: "error" }
    case "lecture_rescheduled":
      return { label: "Lecture Rescheduled", variant: "warning" }
    default:
      return {
        label: notificationType.replace(/_/g, " "),
        variant: "secondary",
      }
  }
}

export function mapDashboardSectionError(error: unknown): {
  title: string
  message: string
  retryable: boolean
} {
  const normalized = normalizeHttpError(error)

  switch (normalized.code) {
    case "STUDENT_PROFILE_NOT_FOUND":
      return {
        title: "Profile unavailable",
        message: "We could not find an active student profile for this institute.",
        retryable: false,
      }
    case "DASHBOARD_LOOKUP_FAILED":
      return {
        title: "Could not load dashboard",
        message: "Your dashboard overview is temporarily unavailable. Please try again.",
        retryable: true,
      }
    case "PRACTICE_DISCOVERY_FAILED":
      return {
        title: "Could not load practice tests",
        message: "Practice test data is temporarily unavailable. Please try again.",
        retryable: true,
      }
    case "PRACTICE_PROGRESS_FAILED":
      return {
        title: "Could not load practice summary",
        message: "Your practice summary could not be loaded right now.",
        retryable: true,
      }
    case "NOTIFICATIONS_LIST_FAILED":
      return {
        title: "Could not load updates",
        message: "Recent notifications could not be loaded right now.",
        retryable: true,
      }
    case "RATE_LIMIT_EXCEEDED":
      return {
        title: "Too many requests",
        message: "Please wait a moment before refreshing this section.",
        retryable: true,
      }
    default:
      if (normalized.status === 403) {
        return {
          title: "Access unavailable",
          message: "You do not currently have access to this section for the selected institute.",
          retryable: false,
        }
      }
      if (normalized.status === 404) {
        return {
          title: "Section unavailable",
          message: "This data is not available for the selected institute right now.",
          retryable: false,
        }
      }
      return {
        title: "Unable to load data",
        message: "Something went wrong while fetching this section. Please retry.",
        retryable: true,
      }
  }
}
