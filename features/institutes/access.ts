import { HttpError } from "@/lib/http"
import type { StudentInstituteContext } from "@/features/institutes/types"

export const SUBSCRIPTION_READ_ONLY_MESSAGE =
  "Your institute's subscription has expired. You currently have read-only access."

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
