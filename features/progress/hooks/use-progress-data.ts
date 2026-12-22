"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getExamRankings,
  getStudentAchievementDetail,
  getStudentAchievements,
  getStudentRewards,
  grantAchievementConsent,
  withdrawAchievementConsent,
} from "@/features/progress/api"
import { progressQueryKeys } from "@/features/progress/query-keys"
import type {
  AchievementConsentField,
  RankingQueryParams,
} from "@/features/progress/types"

const PROGRESS_STALE_TIME = 30_000

export function useExamRankings(
  instituteId: string | null | undefined,
  examId: string | null | undefined,
  params?: RankingQueryParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && examId
        ? progressQueryKeys.examRankings(authId, instituteId, examId, params)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "progress",
            "rankings",
            examId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getExamRankings(instituteId!, examId!, params, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(examId) && enabled,
    staleTime: PROGRESS_STALE_TIME,
    retry: false,
  })
}

export function useStudentRewards(
  instituteId: string | null | undefined,
  limit = 50,
  offset = 0,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? progressQueryKeys.rewards(authId, instituteId, limit, offset)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "progress",
          "rewards",
        ],
    queryFn: ({ signal }) =>
      getStudentRewards(instituteId!, limit, offset, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: PROGRESS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAchievements(
  limit = 50,
  offset = 0,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: progressQueryKeys.achievementsList(authId, limit, offset),
    queryFn: ({ signal }) => getStudentAchievements(limit, offset, signal),
    enabled: isAuthenticated && enabled,
    staleTime: PROGRESS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAchievementDetail(
  achievementId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: achievementId
      ? progressQueryKeys.achievementDetail(authId, achievementId)
      : [
          "student",
          "identity-scoped",
          authId ?? "anonymous",
          "achievements",
          "detail",
          "none",
        ],
    queryFn: ({ signal }) =>
      getStudentAchievementDetail(achievementId!, signal),
    enabled: isAuthenticated && Boolean(achievementId) && enabled,
    staleTime: 0,
    retry: false,
  })
}

export function useGrantAchievementConsentMutation(achievementId: string) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()

  return useMutation({
    mutationFn: (fields: AchievementConsentField[]) =>
      grantAchievementConsent(achievementId, fields),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: progressQueryKeys.achievementDetail(authId, achievementId),
      })
      void queryClient.invalidateQueries({
        queryKey: progressQueryKeys.achievementsRoot(authId),
      })
    },
  })
}

export function useWithdrawAchievementConsentMutation(achievementId: string) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()

  return useMutation({
    mutationFn: (reason?: string) =>
      withdrawAchievementConsent(achievementId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: progressQueryKeys.achievementDetail(authId, achievementId),
      })
      void queryClient.invalidateQueries({
        queryKey: progressQueryKeys.achievementsRoot(authId),
      })
    },
  })
}
