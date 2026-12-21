"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getAttendanceSummary,
  getDailyAttendance,
  getLectureAttendance,
} from "@/features/attendance/api"
import { attendanceQueryKeys } from "@/features/attendance/query-keys"
import type {
  AttendanceSummaryFilterParams,
  DailyAttendanceFilterParams,
  LectureAttendanceFilterParams,
} from "@/features/attendance/types"

const ATTENDANCE_STALE_TIME = 30_000

function isValidOptionalRange(fromDate?: string, toDate?: string): boolean {
  if (!fromDate || !toDate) {
    return true
  }
  return fromDate <= toDate
}

export function useAttendanceSummary(
  instituteId: string | null | undefined,
  filters?: AttendanceSummaryFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidOptionalRange(filters?.from_date, filters?.to_date)

  return useQuery({
    queryKey: instituteId
      ? attendanceQueryKeys.summary(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "attendance",
          "summary",
        ],
    queryFn: ({ signal }) =>
      getAttendanceSummary(instituteId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: ATTENDANCE_STALE_TIME,
    retry: 1,
  })
}

export function useDailyAttendance(
  instituteId: string | null | undefined,
  filters?: DailyAttendanceFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidOptionalRange(filters?.from_date, filters?.to_date)

  return useQuery({
    queryKey: instituteId
      ? attendanceQueryKeys.daily(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "attendance",
          "daily",
        ],
    queryFn: ({ signal }) => getDailyAttendance(instituteId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: ATTENDANCE_STALE_TIME,
    retry: 1,
  })
}

export function useLectureAttendance(
  instituteId: string | null | undefined,
  filters?: LectureAttendanceFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidOptionalRange(filters?.from_date, filters?.to_date)

  return useQuery({
    queryKey: instituteId
      ? attendanceQueryKeys.lectures(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "attendance",
          "lectures",
        ],
    queryFn: ({ signal }) =>
      getLectureAttendance(instituteId!, filters, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: ATTENDANCE_STALE_TIME,
    retry: 1,
  })
}
