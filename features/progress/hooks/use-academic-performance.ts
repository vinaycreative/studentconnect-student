"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getAcademicPerformance,
  getCoursePerformance,
  getSubjectPerformance,
} from "@/features/progress/performance-api"
import type { AcademicPerformanceFilters } from "@/features/progress/performance-schema"
import { progressQueryKeys } from "@/features/progress/query-keys"

const PERF_STALE_TIME = 30_000

export function useAcademicPerformance(
  instituteId: string | null | undefined,
  filters?: AcademicPerformanceFilters,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? progressQueryKeys.academicPerformance(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "progress",
          "academic-performance",
        ],
    queryFn: ({ signal }) =>
      getAcademicPerformance(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: PERF_STALE_TIME,
    retry: 1,
  })
}

export function useCoursePerformance(
  instituteId: string | null | undefined,
  courseId: string | null | undefined,
  filters?: Omit<AcademicPerformanceFilters, "course_id">,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && courseId
        ? progressQueryKeys.coursePerformance(
            authId,
            instituteId,
            courseId,
            filters
          )
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "progress",
            "course-performance",
            courseId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getCoursePerformance(instituteId!, courseId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(courseId) && enabled,
    staleTime: PERF_STALE_TIME,
    retry: false,
  })
}

export function useSubjectPerformance(
  instituteId: string | null | undefined,
  subjectId: string | null | undefined,
  filters?: AcademicPerformanceFilters,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && subjectId
        ? progressQueryKeys.subjectPerformance(
            authId,
            instituteId,
            subjectId,
            filters
          )
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "progress",
            "subject-performance",
            subjectId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getSubjectPerformance(instituteId!, subjectId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(subjectId) && enabled,
    staleTime: PERF_STALE_TIME,
    retry: false,
  })
}
