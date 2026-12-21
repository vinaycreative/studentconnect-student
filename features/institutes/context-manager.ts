"use client"

import { isRequestCanceledError, normalizeHttpError } from "@/lib/http"
import { getQueryClient } from "@/lib/query-client"
import {
  isSessionTerminationCode,
  mapErrorCodeToSessionReason,
} from "@/features/auth/errors"
import { resetStudentClientState } from "@/features/auth/session-manager"
import { useStudentAuthStore } from "@/features/auth/store"
import { getStudentInstituteContext } from "@/features/institutes/api"
import {
  applyInstituteBranding,
  resetInstituteBranding,
} from "@/features/institutes/branding"
import { studentQueryKeys } from "@/features/institutes/query-keys"
import {
  useInstituteStore,
  writeLastInstitutePreference,
} from "@/features/institutes/store"
import type { StudentInstituteContext } from "@/features/institutes/types"

export type SelectInstituteResult =
  | { ok: true; context: StudentInstituteContext }
  | { ok: false; canceled: true }
  | { ok: false; canceled: false; error: unknown }

function purgeInstituteScopedQueries(
  authId: string | null,
  keepInstituteId?: string
): void {
  const queryClient = getQueryClient()
  queryClient.removeQueries({
    predicate: (query) => {
      const key = query.queryKey
      if (!Array.isArray(key) || key[0] !== "student" || key[1] !== "institute-scoped") {
        return false
      }
      if (!keepInstituteId) {
        return true
      }
      return key[2] !== (authId ?? "anonymous") || key[3] !== keepInstituteId
    },
  })
}

/**
 * Atomically transitions the Student Portal to the selected institute.
 *
 * 1. Advances `instituteEpoch` and aborts any in-flight institute requests.
 * 2. Cancels and purges cached queries belonging to any previous institute.
 * 3. Resets root branding CSS variables until fresh context validates.
 * 4. Fetches and Zod-validates `GET /v1/student/institutes/:instituteId/context`.
 * 5. Commits `activeInstituteId`, seeds TanStack Query cache, and applies
 *    safe institute branding only if the epoch is still current.
 */
export async function selectInstitute(
  instituteId: string
): Promise<SelectInstituteResult> {
  const authId = useStudentAuthStore.getState().authId
  const instituteStore = useInstituteStore.getState()
  const queryClient = getQueryClient()

  const { epoch, signal } = instituteStore.beginTransition()
  resetInstituteBranding()

  await queryClient.cancelQueries({
    queryKey: ["student", "institute-scoped"],
  })
  purgeInstituteScopedQueries(authId)

  try {
    const context = await getStudentInstituteContext(instituteId, signal)

    if (useInstituteStore.getState().instituteEpoch !== epoch) {
      return { ok: false, canceled: true }
    }

    const currentAuthId = useStudentAuthStore.getState().authId
    queryClient.setQueryData(
      studentQueryKeys.instituteContext(currentAuthId, context.institute.id),
      context
    )

    const committed = useInstituteStore
      .getState()
      .commitInstitute(context.institute.id, epoch)

    if (!committed) {
      return { ok: false, canceled: true }
    }

    writeLastInstitutePreference(currentAuthId, context.institute.id)
    applyInstituteBranding(context.institute.branding)

    return { ok: true, context }
  } catch (error) {
    if (isRequestCanceledError(error)) {
      return { ok: false, canceled: true }
    }

    const normalized = normalizeHttpError(error)
    if (normalized.status === 401 && isSessionTerminationCode(normalized.code)) {
      const reason = mapErrorCodeToSessionReason(normalized.code) ?? "revoked"
      resetStudentClientState(reason)
      return { ok: false, canceled: false, error: normalized }
    }

    useInstituteStore.getState().abortTransition(epoch)
    resetInstituteBranding()
    return { ok: false, canceled: false, error: normalized }
  }
}

export function clearInstituteSelection(options?: {
  skipAutoSelectOnce?: boolean
}): void {
  const authId = useStudentAuthStore.getState().authId
  const queryClient = getQueryClient()
  useInstituteStore.getState().resetInstitute()
  if (options?.skipAutoSelectOnce) {
    useInstituteStore.getState().setSkipAutoSelectOnce(true)
  }
  resetInstituteBranding()
  void queryClient.cancelQueries({
    queryKey: ["student", "institute-scoped"],
  })
  purgeInstituteScopedQueries(authId)
}
