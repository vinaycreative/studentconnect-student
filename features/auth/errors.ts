import { HttpError, normalizeHttpError } from "@/lib/http"
import type { SessionEndReason } from "@/features/auth/types"

export const SESSION_END_ERROR_CODES = new Set([
  "UNAUTHENTICATED",
  "INVALID_TOKEN",
  "TOKEN_EXPIRED",
  "SESSION_INVALID",
  "SESSION_REVOKED",
  "SESSION_EXPIRED",
  "INVALID_SESSION",
  "REFRESH_REUSE_DETECTED",
  "CSRF_ORIGIN_REJECTED",
  "ACCOUNT_DISABLED",
  "MEMBERSHIP_INACTIVE",
])

export function isSessionTerminationCode(code?: string): boolean {
  return Boolean(code && SESSION_END_ERROR_CODES.has(code))
}

export function mapErrorCodeToSessionReason(code?: string): SessionEndReason {
  switch (code) {
    case "TOKEN_EXPIRED":
    case "SESSION_EXPIRED":
      return "expired"
    case "SESSION_REVOKED":
    case "SESSION_INVALID":
    case "INVALID_SESSION":
      return "revoked"
    case "REFRESH_REUSE_DETECTED":
      return "reuse_detected"
    case "CSRF_ORIGIN_REJECTED":
      return "csrf_rejected"
    case "ACCOUNT_DISABLED":
      return "disabled"
    case "MEMBERSHIP_INACTIVE":
      return "membership_inactive"
    default:
      return null
  }
}

export function getSessionNoticeMessage(reason: SessionEndReason): string | null {
  switch (reason) {
    case "expired":
      return "Your session has expired. Please sign in again to continue."
    case "revoked":
      return "Your session is no longer active. Please sign in again."
    case "reuse_detected":
      return "For your security, your sessions were signed out after a reused session credential was detected. Please sign in again."
    case "csrf_rejected":
      return "Session refresh was blocked by origin security checks. Verify the portal URL matches the allowed backend origin."
    case "disabled":
      return "Your student portal account has been disabled. Contact your institute administrator for help."
    case "membership_inactive":
      return "You do not currently have any active institute memberships linked to this account."
    case "logout":
      return null
    default:
      return null
  }
}

export function mapStudentAuthError(
  error: unknown,
  fallback = "Unable to complete the request. Please try again."
): string {
  const normalized = normalizeHttpError(error)

  if (normalized instanceof HttpError && normalized.status === null) {
    if (normalized.code === "ERR_NETWORK") {
      return "Unable to reach the StudentConnect server. Check your connection and try again."
    }
    if (normalized.code === "ECONNABORTED") {
      return "The request timed out. Please try again."
    }
  }

  switch (normalized.code) {
    case "INVALID_CREDENTIALS":
      return "Invalid login code, email, or password. If signing in with email, ensure it has been verified."
    case "ACTIVATION_INVALID":
      return "This activation link is invalid, expired, or has already been used. Ask your institute to resend a new activation link."
    case "RESET_INVALID":
      return "This password reset link is invalid, expired, or has already been used. Request a new reset link or contact your institute."
    case "RATE_LIMIT_EXCEEDED":
      return "Too many attempts. Please wait a few minutes and try again."
    case "CSRF_ORIGIN_REJECTED":
      return "Session refresh was rejected by origin security policy. Contact support if this persists."
    case "REFRESH_REUSE_DETECTED":
      return "Your sessions were revoked for security reasons. Please sign in again."
    case "INVALID_SESSION":
    case "SESSION_INVALID":
    case "SESSION_REVOKED":
    case "SESSION_EXPIRED":
    case "TOKEN_EXPIRED":
    case "INVALID_TOKEN":
    case "UNAUTHENTICATED":
      return "Your session is no longer valid. Please sign in again."
    case "ACCOUNT_DISABLED":
      return "Your student account is disabled. Contact your institute administrator."
    case "MEMBERSHIP_INACTIVE":
      return "No active institute membership was found for this account."
    case "VALIDATION_ERROR":
      return "Please check the entered details and try again."
    default:
      return normalized.message || fallback
  }
}

export function getSafeNextPath(
  rawNext: string | null | undefined,
  fallback = "/select-institute"
): string {
  if (!rawNext) {
    return fallback
  }
  const trimmed = rawNext.trim()
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return fallback
  }
  if (
    trimmed.startsWith("/login") ||
    trimmed.startsWith("/activate") ||
    trimmed.startsWith("/forgot-password") ||
    trimmed.startsWith("/reset-password")
  ) {
    return fallback
  }
  return trimmed
}

export function isSessionReasonParam(value: string | null): SessionEndReason {
  switch (value) {
    case "expired":
    case "revoked":
    case "reuse_detected":
    case "csrf_rejected":
    case "disabled":
    case "membership_inactive":
    case "logout":
      return value
    default:
      return null
  }
}
