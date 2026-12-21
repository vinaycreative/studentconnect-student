"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getStudentBatchDetail,
  getStudentBatches,
  getStudentCourseDetail,
  getStudentCourses,
  getStudentHolidays,
  getStudentLectures,
  getStudentTimetables,
} from "@/features/learn/api"
import { learnQueryKeys } from "@/features/learn/query-keys"
import type {
  BatchFilterParams,
  HolidayFilterParams,
  ScheduleDateFilterParams,
} from "@/features/learn/types"

const STATIC_ACADEMIC_STALE_TIME = 60_000
const SCHEDULE_STALE_TIME = 30_000

export function useStudentCourses(
  instituteId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? learnQueryKeys.courses(authId, instituteId)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "learn", "courses"],
    queryFn: ({ signal }) => getStudentCourses(instituteId!, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: STATIC_ACADEMIC_STALE_TIME,
    retry: 1,
  })
}

export function useStudentCourseDetail(
  instituteId: string | null | undefined,
  courseId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && courseId
        ? learnQueryKeys.courseDetail(authId, instituteId, courseId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "learn",
            "courses",
            courseId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getStudentCourseDetail(instituteId!, courseId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(courseId) && enabled,
    staleTime: STATIC_ACADEMIC_STALE_TIME,
    retry: false,
  })
}

export function useStudentBatches(
  instituteId: string | null | undefined,
  filters?: BatchFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? learnQueryKeys.batches(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "learn",
          "batches",
        ],
    queryFn: ({ signal }) => getStudentBatches(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: STATIC_ACADEMIC_STALE_TIME,
    retry: 1,
  })
}

export function useStudentBatchDetail(
  instituteId: string | null | undefined,
  batchId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && batchId
        ? learnQueryKeys.batchDetail(authId, instituteId, batchId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "learn",
            "batches",
            batchId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getStudentBatchDetail(instituteId!, batchId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(batchId) && enabled,
    staleTime: STATIC_ACADEMIC_STALE_TIME,
    retry: false,
  })
}

export function useStudentTimetables(
  instituteId: string | null | undefined,
  filters: ScheduleDateFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const hasValidRange =
    Boolean(filters.from_date) &&
    Boolean(filters.to_date) &&
    filters.from_date <= filters.to_date

  return useQuery({
    queryKey: instituteId
      ? learnQueryKeys.timetables(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "learn",
          "timetables",
        ],
    queryFn: ({ signal }) => getStudentTimetables(instituteId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && hasValidRange && enabled,
    staleTime: SCHEDULE_STALE_TIME,
    retry: 1,
  })
}

export function useStudentLectures(
  instituteId: string | null | undefined,
  filters: ScheduleDateFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const hasValidRange =
    Boolean(filters.from_date) &&
    Boolean(filters.to_date) &&
    filters.from_date <= filters.to_date

  return useQuery({
    queryKey: instituteId
      ? learnQueryKeys.lectures(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "learn",
          "lectures",
        ],
    queryFn: ({ signal }) => getStudentLectures(instituteId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && hasValidRange && enabled,
    staleTime: SCHEDULE_STALE_TIME,
    retry: 1,
  })
}

export function useStudentHolidays(
  instituteId: string | null | undefined,
  filters?: HolidayFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const hasValidRange =
    !filters?.from_date ||
    !filters?.to_date ||
    filters.from_date <= filters.to_date

  return useQuery({
    queryKey: instituteId
      ? learnQueryKeys.holidays(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "learn",
          "holidays",
        ],
    queryFn: ({ signal }) => getStudentHolidays(instituteId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && hasValidRange && enabled,
    staleTime: STATIC_ACADEMIC_STALE_TIME,
    retry: 1,
  })
}
