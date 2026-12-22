"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getCompetitiveAttemptReview,
  getOfficialExamResultDetail,
  getOfficialExamResults,
} from "@/features/results/api"
import { resultsQueryKeys } from "@/features/results/query-keys"
import type { ExamResultsFilterParams } from "@/features/results/types"

const RESULTS_STALE_TIME = 30_000

export function useOfficialExamResults(
  instituteId: string | null | undefined,
  filters?: ExamResultsFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? resultsQueryKeys.list(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "exam-results",
          "list",
        ],
    queryFn: ({ signal }) =>
      getOfficialExamResults(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: RESULTS_STALE_TIME,
    retry: 1,
  })
}

export function useOfficialExamResultDetail(
  instituteId: string | null | undefined,
  examId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && examId
        ? resultsQueryKeys.detail(authId, instituteId, examId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "exam-results",
            "detail",
            examId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getOfficialExamResultDetail(instituteId!, examId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(examId) && enabled,
    staleTime: RESULTS_STALE_TIME,
    retry: false,
  })
}

/**
 * Only fetches authorized competitive answer review when explicitly enabled
 * (e.g., when the student opens the Answer Review tab or route).
 * Never caches aggressively so withdrawal/visibility changes take effect promptly.
 */
export function useCompetitiveAttemptReview(
  instituteId: string | null | undefined,
  examId: string | null | undefined,
  attemptId: string | null | undefined,
  enabled = false
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && examId && attemptId
        ? resultsQueryKeys.review(authId, instituteId, examId, attemptId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "exam-results",
            "review",
            examId ?? "none",
            attemptId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getCompetitiveAttemptReview(instituteId!, examId!, attemptId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(examId) &&
      Boolean(attemptId) &&
      enabled,
    staleTime: 0,
    gcTime: 60_000,
    retry: false,
  })
}
