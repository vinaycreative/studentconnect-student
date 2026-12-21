import { http } from "@/lib/http"
import {
  attendanceHistoryResponseSchema,
  attendanceSummaryResponseSchema,
} from "@/features/attendance/schema"
import type {
  AttendanceHistoryPage,
  AttendanceSummary,
  AttendanceSummaryFilterParams,
  DailyAttendanceFilterParams,
  LectureAttendanceFilterParams,
} from "@/features/attendance/types"

export const DEFAULT_DAILY_PAGE_LIMIT = 100
export const DEFAULT_LECTURE_PAGE_LIMIT = 20

export async function getAttendanceSummary(
  instituteId: string,
  filters?: AttendanceSummaryFilterParams,
  signal?: AbortSignal
): Promise<AttendanceSummary> {
  const params: Record<string, string> = {}
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/attendance-summary`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  return attendanceSummaryResponseSchema.parse(response.data).data
}

export async function getDailyAttendance(
  instituteId: string,
  filters?: DailyAttendanceFilterParams,
  signal?: AbortSignal
): Promise<AttendanceHistoryPage> {
  const params: Record<string, string | number> = {
    limit: filters?.limit ?? DEFAULT_DAILY_PAGE_LIMIT,
    offset: filters?.offset ?? 0,
  }
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/daily-attendance`,
    {
      params,
      instituteId,
      signal,
    }
  )

  const parsed = attendanceHistoryResponseSchema.parse(response.data)
  return {
    attendance: parsed.data.attendance,
    timezone: parsed.data.timezone,
    pagination: parsed.pagination,
  }
}

export async function getLectureAttendance(
  instituteId: string,
  filters?: LectureAttendanceFilterParams,
  signal?: AbortSignal
): Promise<AttendanceHistoryPage> {
  const params: Record<string, string | number> = {
    limit: filters?.limit ?? DEFAULT_LECTURE_PAGE_LIMIT,
    offset: filters?.offset ?? 0,
  }
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }
  if (filters?.batch_id) {
    params.batch_id = filters.batch_id
  }
  if (filters?.subject_id) {
    params.subject_id = filters.subject_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/lecture-attendance`,
    {
      params,
      instituteId,
      signal,
    }
  )

  const parsed = attendanceHistoryResponseSchema.parse(response.data)
  return {
    attendance: parsed.data.attendance,
    timezone: parsed.data.timezone,
    pagination: parsed.pagination,
  }
}
