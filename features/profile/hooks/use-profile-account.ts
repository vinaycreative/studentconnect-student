"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  changeStudentPassword,
  getStudentSessions,
  revokeStudentSession,
} from "@/features/profile/api"
import { profileQueryKeys } from "@/features/profile/query-keys"

export function useStudentSessionsQuery(enabled = true) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: profileQueryKeys.sessions(authId),
    queryFn: ({ signal }) => getStudentSessions(signal),
    enabled: enabled && isAuthenticated,
    staleTime: 30_000,
    retry: 1,
  })
}

export function useChangePasswordMutation() {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()

  return useMutation({
    mutationFn: changeStudentPassword,
    onSuccess: () => {
      // Backend keeps the current session active and revokes all other sessions atomically.
      void queryClient.invalidateQueries({
        queryKey: profileQueryKeys.sessions(authId),
      })
    },
  })
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()

  return useMutation({
    mutationFn: revokeStudentSession,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: profileQueryKeys.sessions(authId),
      })
    },
  })
}
