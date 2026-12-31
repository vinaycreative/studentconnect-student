import { normalizeHttpError, HttpError } from "@/lib/http"
import { INSTITUTE_UNAVAILABLE_ERROR_CODES } from "@/features/institutes/errors"
import type {
  StudentInstituteContext,
} from "@/features/institutes/types"

export const SUBSCRIPTION_READ_ONLY_MESSAGE =
  "Some activities are temporarily unavailable. Please contact your institute for assistance."

export const LIMITED_ACCESS_NOTICE_TITLE = "Limited access"
export const LIMITED_ACCESS_NOTICE_DESCRIPTION =
  "You can view your academic records, but some activities are temporarily unavailable. Please contact your institute for assistance."

export const DENIED_ACCESS_TITLE = "Institute access unavailable"
export const DENIED_ACCESS_DESCRIPTION =
  "Access to this institute is currently unavailable. Please contact your institute for assistance."

export type InstituteAccessState = {
  accessMode: "full" | "read_only" | null
  restrictionReason: StudentInstituteContext["restriction_reason"]
  canRead: boolean
  isWritable: boolean
  isAccessDenied: boolean
  isAccessLoading: boolean
  isAccessUnresolved: boolean
}

export function isInstituteReadable(
  context: StudentInstituteContext | null,
  activeInstituteId: string | null,
  isTransitioning: boolean
): boolean {
  return Boolean(
    !isTransitioning &&
      activeInstituteId &&
      context?.institute.id === activeInstituteId &&
      (context.access_mode === "full" || context.access_mode === "read_only")
  )
}

export function isInstituteWritable(
  context: StudentInstituteContext | null,
  activeInstituteId: string | null,
  isTransitioning: boolean
): boolean {
  return Boolean(
    !isTransitioning &&
      activeInstituteId &&
      context?.institute.id === activeInstituteId &&
      context.access_mode === "full"
  )
}

export function isInstituteAccessDeniedError(error: unknown): boolean {
  if (!error) {
    return false
  }
  const normalized = normalizeHttpError(error)
  return Boolean(
    normalized.code && INSTITUTE_UNAVAILABLE_ERROR_CODES.has(normalized.code)
  )
}

export function getInstituteAccessState(params: {
  context: StudentInstituteContext | null
  activeInstituteId: string | null
  isTransitioning: boolean
  isLoading: boolean
  isError: boolean
  error: unknown
}): InstituteAccessState {
  const {
    context,
    activeInstituteId,
    isTransitioning,
    isLoading,
    isError,
    error,
  } = params
  const matchesActiveInstitute = Boolean(
    activeInstituteId && context?.institute.id === activeInstituteId
  )
  const isAccessDenied = Boolean(isError && isInstituteAccessDeniedError(error))
  const isAccessLoading = Boolean(isTransitioning || (isLoading && !matchesActiveInstitute))
  const canRead = isInstituteReadable(context, activeInstituteId, isTransitioning)
  const isWritable = isInstituteWritable(context, activeInstituteId, isTransitioning)
  const isAccessUnresolved = Boolean(
    !isAccessLoading && !isAccessDenied && !matchesActiveInstitute
  )

  return {
    accessMode: matchesActiveInstitute && !isTransitioning ? context!.access_mode : null,
    restrictionReason:
      matchesActiveInstitute && !isTransitioning
        ? context!.restriction_reason
        : null,
    canRead,
    isWritable,
    isAccessDenied,
    isAccessLoading,
    isAccessUnresolved,
  }
}

export function assertInstituteWritable(
  context: StudentInstituteContext | null,
  activeInstituteId: string | null,
  isTransitioning: boolean
): void {
  if (isTransitioning || !activeInstituteId || context?.institute.id !== activeInstituteId) {
    throw new HttpError("Institute access is still being verified. Please try again.", {
      code: "INSTITUTE_CONTEXT_UNAVAILABLE",
    })
  }

  if (context.access_mode === "read_only") {
    throw new HttpError(SUBSCRIPTION_READ_ONLY_MESSAGE, {
      status: 403,
      code: "SUBSCRIPTION_READ_ONLY",
    })
  }
}
