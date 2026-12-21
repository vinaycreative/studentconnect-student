import { normalizeHttpError } from "@/lib/http"
import type {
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
