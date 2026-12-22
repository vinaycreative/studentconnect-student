"use client"

import {
  configureHttpAuth,
  configureHttpInstitute,
  HttpError,
  normalizeHttpError,
} from "@/lib/http"
import { getQueryClient } from "@/lib/query-client"
import {
  logoutStudent,
  refreshStudentSession,
} from "@/features/auth/api"
import {
  isSessionTerminationCode,
  mapErrorCodeToSessionReason,
} from "@/features/auth/errors"
import {
  readSessionHint,
  useStudentAuthStore,
} from "@/features/auth/store"
import type { SessionEndReason } from "@/features/auth/types"
import { resetInstituteBranding } from "@/features/institutes/branding"
import { useInstituteStore } from "@/features/institutes/store"

export type BootstrapSessionResult =
  | { status: "authenticated" }
  | { status: "unauthenticated" }
  | { status: "error"; error: HttpError }

let inFlightRefresh: Promise<string | null> | null = null
let inFlightBootstrap: Promise<BootstrapSessionResult> | null = null
let httpConfigured = false

export function resetStudentClientState(reason: SessionEndReason = null): void {
  const queryClient = getQueryClient()
  useInstituteStore.getState().resetInstitute()
  resetInstituteBranding()
  void queryClient.cancelQueries()
  queryClient.clear()
  useStudentAuthStore.getState().clearSession(reason)
}

/**
 * Single-flight refresh token rotation via the HttpOnly `sc_student_refresh`
 * cookie. Sharing one promise prevents concurrent requests (or React StrictMode
 * double-effects) from replaying a rotated refresh token and triggering
 * `REFRESH_REUSE_DETECTED`.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh
  }

  inFlightRefresh = (async () => {
    try {
      const data = await refreshStudentSession()
      useStudentAuthStore.getState().setAuthenticatedSession({
        accessToken: data.access_token,
        session: data.session,
      })
      return data.access_token
    } catch (error) {
      const normalized = normalizeHttpError(error)
      const reason =
        mapErrorCodeToSessionReason(normalized.code) ??
        (isSessionTerminationCode(normalized.code) ? "revoked" : null)

      if (normalized.status === 401 || normalized.status === 403 || reason) {
        resetStudentClientState(reason ?? "revoked")
        return null
      }

      // Network / 429 / 5xx errors: do not falsely claim session was revoked,
      // but clear initializing state so UI can display an error or retry.
      const store = useStudentAuthStore.getState()
      if (!store.accessToken) {
        store.setStatus("unauthenticated")
        store.markBootstrapped()
      }
      throw normalized
    } finally {
      inFlightRefresh = null
    }
  })()

  return inFlightRefresh
}

export function ensureHttpClientsConfigured(): void {
  if (httpConfigured) {
    return
  }
  httpConfigured = true

  configureHttpAuth({
    getAccessToken: () => useStudentAuthStore.getState().accessToken,
    refreshAccessToken,
  })

  configureHttpInstitute({
    getActiveInstituteId: () => useInstituteStore.getState().activeInstituteId,
    isTransitioning: () => useInstituteStore.getState().isTransitioning,
    getInstituteEpoch: () => useInstituteStore.getState().instituteEpoch,
    getRequestSignal: () =>
      useInstituteStore.getState().abortController?.signal,
  })
}

/**
 * Restores a student session on app boot or protected route entry.
 *
 * - `requireCheck: true` (protected routes): always attempts cookie refresh
 *   when no in-memory access token exists.
 * - `requireCheck: false` (public auth routes): skips the network call when the
 *   non-sensitive `sc_student_has_session` hint is absent, preserving the
 *   backend's 10 req / 15 min `/refresh` rate-limit budget.
 */
export async function bootstrapStudentSession(options?: {
  requireCheck?: boolean
}): Promise<BootstrapSessionResult> {
  ensureHttpClientsConfigured()

  const store = useStudentAuthStore.getState()
  if (store.accessToken && store.status === "authenticated") {
    return { status: "authenticated" }
  }

  const shouldRefresh = options?.requireCheck === true || readSessionHint()
  if (!shouldRefresh) {
    if (store.status === "initializing") {
      store.setStatus("unauthenticated")
      store.markBootstrapped()
    }
    return { status: "unauthenticated" }
  }

  if (inFlightBootstrap) {
    return inFlightBootstrap
  }

  inFlightBootstrap = (async (): Promise<BootstrapSessionResult> => {
    try {
      const token = await refreshAccessToken()
      return token
        ? { status: "authenticated" }
        : { status: "unauthenticated" }
    } catch (error) {
      return { status: "error", error: normalizeHttpError(error) }
    } finally {
      inFlightBootstrap = null
    }
  })()

  return inFlightBootstrap
}

export async function performStudentLogout(): Promise<void> {
  const hasToken = Boolean(useStudentAuthStore.getState().accessToken)
  try {
    if (hasToken) {
      await logoutStudent()
    }
  } catch {
    // Always clear client state even if the remote session was already revoked/expired
  } finally {
    resetStudentClientState("logout")
  }
}
