import { normalizeHttpError } from "@/lib/http"
import type { StudentNotification } from "@/features/dashboard/types"

export const DASHBOARD_PRACTICE_LIMIT = 4
export const DASHBOARD_NOTIFICATIONS_FETCH_LIMIT = 30
export const DASHBOARD_NOTIFICATIONS_DISPLAY_LIMIT = 5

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

export function formatInstituteDate(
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
    year: "numeric",
  }).format(new Date(timestamp))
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

export function getNotificationTypeMeta(notificationType: string): {
  label: string
  variant: "default" | "info" | "success" | "warning" | "secondary"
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
    default:
      return {
        label: notificationType.replace(/_/g, " "),
        variant: "secondary",
      }
  }
}

/**
 * The backend notifications endpoint currently returns items across all linked
 * institutes and does not exclude expired rows. Filter strictly to the active
 * institute and unexpired timestamps before displaying.
 */
export function filterAndScopeNotifications(
  notifications: StudentNotification[],
  activeInstituteId: string,
  nowMs: number = Date.now()
): { items: StudentNotification[]; wasFiltered: boolean } {
  const scoped = notifications.filter((item) => {
    if (item.institute_id !== activeInstituteId) {
      return false
    }
    if (item.expires_at) {
      const expiresMs = Date.parse(item.expires_at)
      if (!Number.isNaN(expiresMs) && expiresMs <= nowMs) {
        return false
      }
    }
    return true
  })

  scoped.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

  return {
    items: scoped.slice(0, DASHBOARD_NOTIFICATIONS_DISPLAY_LIMIT),
    wasFiltered: scoped.length !== notifications.length,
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
