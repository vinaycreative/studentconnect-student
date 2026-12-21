import type { z } from "zod"

import type {
  attendanceGroupSchema,
  attendanceLectureRefSchema,
  attendanceMetricSchema,
  attendanceRecordSchema,
  attendanceStatusSchema,
  attendanceSummarySchema,
  attendanceVisitSchema,
  paginationSchema,
} from "@/features/attendance/schema"

export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>
export type AttendanceMetric = z.infer<typeof attendanceMetricSchema>
export type AttendanceGroup = z.infer<typeof attendanceGroupSchema>
export type AttendanceSummary = z.infer<typeof attendanceSummarySchema>
export type AttendanceLectureRef = z.infer<typeof attendanceLectureRefSchema>
export type AttendanceVisit = z.infer<typeof attendanceVisitSchema>
export type AttendanceRecord = z.infer<typeof attendanceRecordSchema>
export type AttendancePagination = z.infer<typeof paginationSchema>

export type AttendanceHistoryPage = {
  attendance: AttendanceRecord[]
  timezone: string
  pagination: AttendancePagination
}

export type AttendanceSummaryFilterParams = {
  from_date?: string
  to_date?: string
  course_id?: string
}

export type DailyAttendanceFilterParams = {
  from_date?: string
  to_date?: string
  course_id?: string
  limit?: number
  offset?: number
}

export type LectureAttendanceFilterParams = {
  from_date?: string
  to_date?: string
  course_id?: string
  batch_id?: string
  subject_id?: string
  limit?: number
  offset?: number
}
