"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  changeStudentPassword,
  getStudentIdCard,
  getStudentProfile,
  getStudentSessions,
  revokeStudentSession,
} from "@/features/profile/api"
import { profileQueryKeys } from "@/features/profile/query-keys"
import { shouldRetryProfileQuery } from "@/features/profile/utils"

export function useStudentProfileQuery(
  instituteId: string | null,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? profileQueryKeys.profile(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "profile",
          "detail",
        ],
    queryFn: ({ signal }) => getStudentProfile(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 60_000,
    retry: shouldRetryProfileQuery,
  })
}

export function useStudentIdCardQuery(
  instituteId: string | null,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? profileQueryKeys.idCard(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "profile",
          "id-card",
        ],
    queryFn: ({ signal }) => getStudentIdCard(instituteId!, signal),
    enabled: enabled && isAuthenticated && Boolean(instituteId),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: shouldRetryProfileQuery,
  })
}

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
