"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { getStudentExamDetail, getStudentExams } from "@/features/exams/api"
import { examsQueryKeys } from "@/features/exams/query-keys"
import type { StudentExamFilterParams } from "@/features/exams/types"

const EXAMS_STALE_TIME = 30_000

export function useStudentExams(
  instituteId: string | null | undefined,
  filters?: StudentExamFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? examsQueryKeys.list(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "exams",
          "list",
        ],
    queryFn: ({ signal }) => getStudentExams(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: EXAMS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentExamDetail(
  instituteId: string | null | undefined,
  examId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && examId
        ? examsQueryKeys.detail(authId, instituteId, examId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "exams",
            "detail",
            examId ?? "none",
          ],
    queryFn: ({ signal }) => getStudentExamDetail(instituteId!, examId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(examId) && enabled,
    staleTime: EXAMS_STALE_TIME,
    retry: false,
  })
}
