"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import type { StartCompetitiveAttemptRequest } from "@/features/exams/types"
import {
  getPracticeAttempt,
  getPracticeAttemptHistory,
  getPracticeAttemptReview,
  getPracticeProgress,
  getPracticeTests,
  startOrResumePracticeAttempt,
} from "@/features/practice/api"
import { practiceQueryKeys } from "@/features/practice/query-keys"
import { assertInstituteWritable } from "@/features/institutes/access"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { mapPracticeError } from "@/features/practice/utils"
import type { PracticeListFilterParams } from "@/features/practice/types"

const PRACTICE_STALE_TIME = 20_000

export function usePracticeTests(
  instituteId: string | null | undefined,
  filters?: PracticeListFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? practiceQueryKeys.list(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "practice",
          "list",
        ],
    queryFn: ({ signal }) => getPracticeTests(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: PRACTICE_STALE_TIME,
    retry: 1,
  })
}

export function usePracticeProgress(
  instituteId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? practiceQueryKeys.progress(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "practice",
          "progress",
        ],
    queryFn: ({ signal }) => getPracticeProgress(instituteId!, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: PRACTICE_STALE_TIME,
    retry: 1,
  })
}

export function usePracticeAttemptHistory(
  instituteId: string | null | undefined,
  testId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && testId
        ? practiceQueryKeys.history(authId, instituteId, testId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "practice",
            "history",
            testId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getPracticeAttemptHistory(instituteId!, testId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(testId) && enabled,
    staleTime: PRACTICE_STALE_TIME,
    retry: false,
  })
}

export function usePracticeAttemptQuery(
  instituteId: string | null | undefined,
  testId: string | null | undefined,
  attemptId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && testId && attemptId
        ? practiceQueryKeys.attempt(authId, instituteId, testId, attemptId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "practice",
            "attempt",
            testId ?? "none",
            attemptId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getPracticeAttempt(instituteId!, testId!, attemptId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(testId) &&
      Boolean(attemptId) &&
      enabled,
    staleTime: 0,
    gcTime: 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
  })
}

export function usePracticeReviewQuery(
  instituteId: string | null | undefined,
  testId: string | null | undefined,
  attemptId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && testId && attemptId
        ? practiceQueryKeys.review(authId, instituteId, testId, attemptId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "practice",
            "review",
            testId ?? "none",
            attemptId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getPracticeAttemptReview(instituteId!, testId!, attemptId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(testId) &&
      Boolean(attemptId) &&
      enabled,
    staleTime: 60_000,
    retry: false,
  })
}

export function useStartOrResumePracticeMutation(
  instituteId: string | null | undefined,
  testId: string
) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()
  const { context, activeInstituteId, isTransitioning, refetch } =
    useActiveInstituteContext()

  return useMutation({
    mutationFn: async (input?: StartCompetitiveAttemptRequest) => {
      assertInstituteWritable(context, activeInstituteId, isTransitioning)
      if (!instituteId) {
        throw new Error("Active institute is required to start practice.")
      }
      if (instituteId !== activeInstituteId) {
        throw new Error("Active institute changed. Please try again.")
      }
      return startOrResumePracticeAttempt(instituteId, testId, input)
    },
    onSuccess: (payload) => {
      if (!instituteId) {
        return
      }
      queryClient.setQueryData(
        practiceQueryKeys.attempt(
          authId,
          instituteId,
          testId,
          payload.attempt.id
        ),
        payload
      )
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.history(authId, instituteId, testId),
      })
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.root(authId, instituteId),
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey[5] === "list",
      })
    },
    onError: (error) => {
      if (mapPracticeError(error).code === "SUBSCRIPTION_READ_ONLY") {
        void refetch()
      }
    },
  })
}
