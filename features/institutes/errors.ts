import { normalizeHttpError } from "@/lib/http"

export const INSTITUTE_UNAVAILABLE_ERROR_CODES = new Set([
  "STUDENT_MEMBERSHIP_RESTRICTED",
  "INSTITUTE_UNAVAILABLE",
  "SUBSCRIPTION_REQUIRED",
  "STUDENT_PORTAL_DISABLED",
  "STUDENT_MEMBERSHIP_NOT_FOUND",
])

export function mapInstituteContextError(
  error: unknown,
  fallback = "Unable to load institute context. Please try again."
): { title: string; message: string; code?: string; retryable: boolean } {
  const normalized = normalizeHttpError(error)

  switch (normalized.code) {
    case "STUDENT_MEMBERSHIP_RESTRICTED":
      return {
        title: "Membership restricted",
        message:
          "Your student profile at this institute is currently inactive or restricted. Contact the institute administration to restore access.",
        code: normalized.code,
        retryable: false,
      }
    case "INSTITUTE_UNAVAILABLE":
      return {
        title: "Institute unavailable",
        message:
          "This institute is currently unavailable on StudentConnect. Try another institute or contact administration.",
        code: normalized.code,
        retryable: false,
      }
    case "SUBSCRIPTION_REQUIRED":
      return {
        title: "Institute access unavailable",
        message:
          "Access to this institute is currently unavailable. Please contact your institute for assistance.",
        code: normalized.code,
        retryable: false,
      }
    case "STUDENT_PORTAL_DISABLED":
      return {
        title: "Institute access unavailable",
        message:
          "Access to the Student Portal for this institute is currently unavailable. Please contact your institute for assistance.",
        code: normalized.code,
        retryable: false,
      }
    case "STUDENT_MEMBERSHIP_NOT_FOUND":
      return {
        title: "Membership not found",
        message:
          "Your account is not linked to this institute. Refresh your institute list and try again.",
        code: normalized.code,
        retryable: false,
      }
    case "ENTITLEMENT_LOOKUP_FAILED":
      return {
        title: "Unable to verify access",
        message:
          "We could not verify this institute's portal access right now. Please try again in a moment.",
        code: normalized.code,
        retryable: true,
      }
    case "STUDENT_CONTEXT_LOOKUP_FAILED":
      return {
        title: "Unable to load institute details",
        message:
          "Something went wrong while loading your institute context. Please try again.",
        code: normalized.code,
        retryable: true,
      }
    case "ERR_NETWORK":
      return {
        title: "Connection issue",
        message:
          "Unable to reach the StudentConnect server. Check your connection and try again.",
        code: normalized.code,
        retryable: true,
      }
    default:
      return {
        title: "Unable to load institute",
        message: normalized.message || fallback,
        code: normalized.code,
        retryable: true,
      }
  }
}

export function getMembershipRestrictionLabel(status: string): string {
  switch (status.toLowerCase()) {
    case "active":
      return "Portal unavailable"
    case "inactive":
      return "Restricted"
    case "archived":
      return "Archived"
    case "suspended":
      return "Suspended"
    default:
      return "Unavailable"
  }
}

export function getMembershipRestrictionDescription(status: string): string {
  switch (status.toLowerCase()) {
    case "active":
      return "Your profile is active, but this institute is unavailable or Student Portal is not enabled."
    case "inactive":
      return "Your access to this institute has been restricted by institute staff."
    case "archived":
      return "This student membership has been archived."
    case "suspended":
      return "This student membership is currently suspended."
    default:
      return "This membership is not currently eligible for Student Portal access."
  }
}
