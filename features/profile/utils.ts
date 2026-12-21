import { normalizeHttpError } from "@/lib/http"
import {
  INSTITUTE_UNAVAILABLE_ERROR_CODES,
  mapInstituteContextError,
} from "@/features/institutes/errors"
import type {
  StudentEducationDetails,
  StudentIdCardItem,
  StudentProfile,
  StudentSessionItem,
  StudentSessionStatus,
} from "@/features/profile/types"

function resolveSafeTimeZone(timeZone?: string | null): string {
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

export function formatProfileDate(iso: string | null | undefined): string | null {
  if (!iso) {
    return null
  }
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1])
    const month = Number(dateOnlyMatch[2])
    const day = Number(dateOnlyMatch[3])
    const date = new Date(Date.UTC(year, month - 1, day))
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null
    }
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date)
  }

  const timestamp = Date.parse(iso)
  if (Number.isNaN(timestamp)) {
    return null
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp))
}

export function formatIssuedAtDate(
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
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: resolveSafeTimeZone(timeZone),
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp))
}

export function formatGenderLabel(
  gender: string | null | undefined
): string | null {
  if (!gender) {
    return null
  }
  const normalized = gender.trim().toLowerCase()
  switch (normalized) {
    case "male":
      return "Male"
    case "female":
      return "Female"
    case "other":
      return "Other"
    case "unspecified":
      return "Prefer not to say"
    default:
      return gender.charAt(0).toUpperCase() + gender.slice(1)
  }
}

export function formatStudentStatus(status: string | null | undefined): {
  label: string
  variant: "success" | "warning" | "error" | "secondary"
} {
  const normalized = (status ?? "").trim().toLowerCase()
  switch (normalized) {
    case "active":
      return { label: "Active", variant: "success" }
    case "on_hold":
      return { label: "On hold", variant: "warning" }
    case "inactive":
    case "suspended":
      return {
        label: normalized.charAt(0).toUpperCase() + normalized.slice(1),
        variant: "error",
      }
    case "archived":
      return { label: "Archived", variant: "secondary" }
    default:
      return {
        label: normalized
          ? normalized.replace(/_/g, " ")
          : "Unknown",
        variant: "secondary",
      }
  }
}

export function formatAddressText(
  profile: Pick<StudentProfile, "address" | "city" | "state" | "postal_code">
): string | null {
  const cityState = [profile.city?.trim(), profile.state?.trim()]
    .filter(Boolean)
    .join(", ")
  const locality = [cityState, profile.postal_code?.trim()]
    .filter(Boolean)
    .join(" - ")
  const full = [profile.address?.trim(), locality].filter(Boolean).join(", ")
  return full.length > 0 ? full : null
}

const EDUCATION_KEY_LABELS: Record<string, string> = {
  qualification: "Qualification",
  school_name: "School / Institution",
  institution: "School / Institution",
  board: "Board / University",
  passing_year: "Passing year",
  percentage: "Percentage",
  class: "Class / Grade",
  grade: "Grade",
  stream: "Stream",
}

const ORDERED_EDUCATION_KEYS = [
  "qualification",
  "school_name",
  "board",
  "passing_year",
  "percentage",
] as const

export function getEducationEntries(
  education: StudentEducationDetails | null | undefined
): Array<{ label: string; value: string; mono?: boolean }> {
  if (!education) {
    return []
  }

  const entries: Array<{ label: string; value: string; mono?: boolean }> = []
  const visited = new Set<string>()

  const pushEntry = (key: string, raw: unknown) => {
    if (visited.has(key) || raw === null || raw === undefined) {
      return
    }
    if (typeof raw === "string") {
      const trimmed = raw.trim()
      if (!trimmed) {
        return
      }
      visited.add(key)
      entries.push({
        label:
          EDUCATION_KEY_LABELS[key] ??
          key
            .replace(/_/g, " ")
            .replace(/^\w/, (char) => char.toUpperCase()),
        value: trimmed,
      })
      return
    }
    if (typeof raw === "number" && Number.isFinite(raw)) {
      visited.add(key)
      entries.push({
        label:
          EDUCATION_KEY_LABELS[key] ??
          key
            .replace(/_/g, " ")
            .replace(/^\w/, (char) => char.toUpperCase()),
        value: key === "percentage" ? `${raw}%` : String(raw),
        mono: true,
      })
    }
  }

  for (const key of ORDERED_EDUCATION_KEYS) {
    pushEntry(key, education[key])
  }
  for (const [key, value] of Object.entries(education)) {
    pushEntry(key, value)
  }

  return entries
}

export function hasEducationDetails(
  education: StudentEducationDetails | null | undefined
): boolean {
  return getEducationEntries(education).length > 0
}

export function formatCardSourceLabel(source: string | null | undefined): string {
  switch ((source ?? "").trim().toLowerCase()) {
    case "generated":
    case "system":
      return "System issued"
    case "external":
    case "imported":
      return "Institute issued"
    default:
      return "Issued"
  }
}

/**
 * Strictly returns the backend-issued barcode value only for an active card.
 * Never substitutes student UUID, student code, or any locally generated token.
 */
export function getActiveCardBarcodeValue(
  card: StudentIdCardItem | null | undefined
): string | null {
  if (!card || card.status !== "active") {
    return null
  }
  const barcodeValue = card.barcode_value.trim()
  const cardToken = card.card_token.trim()
  if (!barcodeValue || !cardToken) {
    return null
  }
  return barcodeValue
}

export function shouldRetryProfileQuery(
  failureCount: number,
  error: unknown
): boolean {
  if (failureCount >= 1) {
    return false
  }
  const normalized = normalizeHttpError(error)
  if (
    normalized.status === 400 ||
    normalized.status === 401 ||
    normalized.status === 403 ||
    normalized.status === 404
  ) {
    return false
  }
  if (
    normalized.code === "INSTITUTE_CONTEXT_MISMATCH" ||
    normalized.code === "INSTITUTE_CONTEXT_MISSING" ||
    normalized.code === "INSTITUTE_CONTEXT_TRANSITIONING"
  ) {
    return false
  }
  return true
}

export function mapProfileError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  restricted: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.code && INSTITUTE_UNAVAILABLE_ERROR_CODES.has(normalized.code)) {
    const mapped = mapInstituteContextError(error)
    return {
      title: mapped.title,
      message: mapped.message,
      retryable: mapped.retryable,
      restricted: true,
    }
  }

  if (normalized.status === 401) {
    return {
      title: "Session expired",
      message: "Your session is no longer valid. Please sign in again.",
      retryable: false,
      restricted: false,
    }
  }

  if (normalized.code === "STUDENT_PROFILE_NOT_FOUND") {
    return {
      title: "Profile unavailable",
      message: "Your student profile could not be found for this institute.",
      retryable: false,
      restricted: false,
    }
  }

  if (normalized.code === "RATE_LIMIT_EXCEEDED") {
    return {
      title: "Too many requests",
      message: "Please wait a moment before refreshing your profile.",
      retryable: true,
      restricted: false,
    }
  }

  return {
    title: "Unable to load profile",
    message:
      "We could not load your full student profile details right now. Please try again.",
    retryable: true,
    restricted: false,
  }
}

export function mapIdCardError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  restricted: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.code && INSTITUTE_UNAVAILABLE_ERROR_CODES.has(normalized.code)) {
    const mapped = mapInstituteContextError(error)
    return {
      title: mapped.title,
      message: mapped.message,
      retryable: mapped.retryable,
      restricted: true,
    }
  }

  if (normalized.status === 401) {
    return {
      title: "Session expired",
      message: "Your session is no longer valid. Please sign in again.",
      retryable: false,
      restricted: false,
    }
  }

  if (normalized.code === "RATE_LIMIT_EXCEEDED") {
    return {
      title: "Too many requests",
      message: "Please wait a moment before refreshing your digital ID card.",
      retryable: true,
      restricted: false,
    }
  }

  return {
    title: "Unable to load digital ID card",
    message:
      "We could not verify your active digital ID card right now. Please retry.",
    retryable: true,
    restricted: false,
  }
}

export function formatSessionDateTime(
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
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: resolveSafeTimeZone(timeZone),
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp))
}

export function getSessionStatus(
  session: StudentSessionItem,
  currentSessionId?: string | null,
  nowMs: number = Date.now()
): StudentSessionStatus {
  if (session.revoked_at) {
    return "revoked"
  }
  const expiresMs = Date.parse(session.expires_at)
  if (!Number.isNaN(expiresMs) && expiresMs <= nowMs) {
    return "expired"
  }
  if (currentSessionId && session.id === currentSessionId) {
    return "current"
  }
  return "active"
}

export function formatUserAgentSummary(userAgent: string | null): string {
  if (!userAgent || userAgent.trim().length === 0) {
    return "Unknown device"
  }

  const ua = userAgent
  let browser = "Browser"
  if (/Edg\//i.test(ua)) {
    browser = "Edge"
  } else if (/Chrome\//i.test(ua) && !/Chromium\//i.test(ua)) {
    browser = "Chrome"
  } else if (/Firefox\//i.test(ua)) {
    browser = "Firefox"
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = "Safari"
  } else if (/curl\//i.test(ua)) {
    browser = "CLI client"
  }

  let os = ""
  if (/iPhone|iPad|iPod/i.test(ua)) {
    os = "iOS"
  } else if (/Android/i.test(ua)) {
    os = "Android"
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = "macOS"
  } else if (/Windows/i.test(ua)) {
    os = "Windows"
  } else if (/Linux/i.test(ua)) {
    os = "Linux"
  }

  return os ? `${browser} on ${os}` : browser
}

export function mapChangePasswordError(error: unknown): string {
  const normalized = normalizeHttpError(error)

  switch (normalized.code) {
    case "INVALID_CREDENTIALS":
      return "Your current password is incorrect. Please check and try again."
    case "VALIDATION_ERROR":
      return "Please check your password details. New passwords must be 10–128 characters."
    case "RATE_LIMIT_EXCEEDED":
      return "Too many password change attempts. Please wait a few minutes and try again."
    case "TOKEN_EXPIRED":
    case "SESSION_EXPIRED":
    case "SESSION_REVOKED":
    case "UNAUTHENTICATED":
      return "Your session expired. Please sign in again before changing your password."
    default:
      return normalized.message || "Unable to change your password right now."
  }
}

export function mapSessionsError(error: unknown): {
  message: string
  retryable: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.code === "RATE_LIMIT_EXCEEDED") {
    return {
      message: "Too many requests. Please wait a moment and retry.",
      retryable: true,
    }
  }

  return {
    message:
      normalized.status === 401
        ? "Your session is no longer valid. Please sign in again."
        : "Unable to load your active sessions right now.",
    retryable: normalized.status !== 401,
  }
}
