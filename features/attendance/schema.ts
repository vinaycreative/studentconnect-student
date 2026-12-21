import { z } from "zod"

import {
  attendanceGroupSchema,
  attendanceMetricSchema,
  attendanceSummarySchema,
} from "@/features/dashboard/schema"

export {
  attendanceGroupSchema,
  attendanceMetricSchema,
  attendanceSummarySchema,
}

export const attendanceStatusSchema = z.enum([
  "present",
  "late",
  "absent",
  "excused",
])

export const paginationSchema = z.object({
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
})

const courseSummaryRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

const batchSummaryRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

const branchSummaryRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

/**
 * Matches the backend projection for `lecture` inside daily-attendance and
 * lecture-attendance responses (omits course/batch/branch which live on the
 * parent attendance record).
 */
export const attendanceLectureRefSchema = z.object({
  id: z.string().uuid(),
  title: z.string().nullable(),
  starts_at: z.string(),
  ends_at: z.string(),
  status: z.string(),
  subject: z
    .object({
      id: z.string().uuid(),
      code: z.string().nullable(),
      name: z.string(),
    })
    .nullable(),
  faculty: z
    .object({
      id: z.string().uuid(),
      professor_code: z.string().nullable(),
      name: z.string(),
      photo_url: z.string().nullable(),
    })
    .nullable(),
  location: z
    .object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
      branch_id: z.string().uuid(),
    })
    .nullable(),
})

export const attendanceVisitSchema = z.object({
  id: z.string().uuid(),
  status: z.string(),
  checked_in_at: z.string(),
  checked_out_at: z.string().nullable(),
})

export const attendanceRecordSchema = z.object({
  id: z.string().uuid(),
  status: attendanceStatusSchema,
  marked_at: z.string(),
  attendance_date: z.string(),
  attendance_type: z.string(),
  session_id: z.string().uuid(),
  batch_assignment_id: z.string().uuid(),
  course: courseSummaryRefSchema.nullable(),
  batch: batchSummaryRefSchema,
  branch: branchSummaryRefSchema.nullable(),
  lecture: attendanceLectureRefSchema.nullable(),
  check_in_at: z.string().nullable(),
  check_out_at: z.string().nullable(),
  visits: z.array(attendanceVisitSchema).default([]),
})

export const attendanceSummaryResponseSchema = z.object({
  data: attendanceSummarySchema,
})

export const attendanceHistoryDataSchema = z.object({
  attendance: z.array(attendanceRecordSchema),
  timezone: z.string(),
})

export const attendanceHistoryResponseSchema = z.object({
  data: attendanceHistoryDataSchema,
  pagination: paginationSchema,
})
