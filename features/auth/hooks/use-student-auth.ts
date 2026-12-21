"use client"

import { useMutation, useQuery } from "@tanstack/react-query"

import { getQueryClient } from "@/lib/query-client"
import {
  activateStudentAccount,
  getStudentMe,
  loginStudent,
  requestStudentPasswordReset,
  resetStudentPassword,
} from "@/features/auth/api"
import {
  ensureHttpClientsConfigured,
  performStudentLogout,
  resetStudentClientState,
} from "@/features/auth/session-manager"
import { useStudentAuthStore } from "@/features/auth/store"
import { resetInstituteBranding } from "@/features/institutes/branding"
import { studentQueryKeys } from "@/features/institutes/query-keys"
import { useInstituteStore } from "@/features/institutes/store"

export function useStudentAuth() {
  const accessToken = useStudentAuthStore((state) => state.accessToken)
  const authId = useStudentAuthStore((state) => state.authId)
  const account = useStudentAuthStore((state) => state.account)
  const session = useStudentAuthStore((state) => state.session)
  const status = useStudentAuthStore((state) => state.status)
  const sessionEndReason = useStudentAuthStore(
    (state) => state.sessionEndReason
  )
  const hasBootstrapped = useStudentAuthStore((state) => state.hasBootstrapped)

  return {
    isAuthenticated: status === "authenticated" && Boolean(accessToken),
    isInitializing: status === "initializing",
    authId,
    account,
    session,
    status,
    sessionEndReason,
    hasBootstrapped,
  }
}

export function useStudentMeQuery(enabled = true) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: studentQueryKeys.me(authId),
    queryFn: async () => {
      const me = await getStudentMe()
      useStudentAuthStore.getState().setAuthId(me.auth_id)
      return me
    },
    enabled: enabled && isAuthenticated,
    staleTime: 60_000,
    retry: 1,
  })
}

export function useLoginMutation() {
  return useMutation({
    mutationFn: async (payload: { identifier: string; password: string }) => {
      ensureHttpClientsConfigured()
      return loginStudent(payload)
    },
    onSuccess: (data) => {
      const queryClient = getQueryClient()
      useInstituteStore.getState().resetInstitute()
      resetInstituteBranding()
      queryClient.clear()
      useStudentAuthStore.getState().setAuthenticatedSession({
        accessToken: data.access_token,
        authId: data.account.id,
        account: data.account,
        session: data.session,
      })
    },
  })
}

export function useActivateAccountMutation() {
  return useMutation({
    mutationFn: activateStudentAccount,
  })
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: requestStudentPasswordReset,
  })
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: resetStudentPassword,
    onSuccess: () => {
      // Backend revokes all active sessions atomically on password reset.
      resetStudentClientState(null)
    },
  })
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: performStudentLogout,
  })
}
