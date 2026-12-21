import { z } from "zod"

import { dashboardLectureSchema } from "@/features/dashboard/schema"

export const courseSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  duration_value: z.number().nullable().optional(),
  duration_unit: z.string().nullable().optional(),
  status: z.string(),
})

export const courseRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

export const branchSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  status: z.string().optional(),
})

export const batchSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  course_id: z.string().uuid(),
  branch_id: z.string().uuid(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  status: z.string().optional(),
})

export const subjectSummarySchema = z.object({
  id: z.string().uuid(),
  code: z.string().nullable(),
  name: z.string(),
})

export const facultyAssignmentSchema = z.object({
  id: z.string().uuid(),
  professor_code: z.string().nullable(),
  status: z.string().optional(),
  name: z.string(),
  photo_url: z.string().nullable().optional(),
  subject_id: z.string().uuid().nullable().optional(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  assignment_status: z.string().optional(),
})

export const enrollmentBatchAssignmentSchema = z.object({
  assignment_id: z.string().uuid(),
  roll_number: z.string().nullable(),
  start_date: z.string(),
  end_date: z.string().nullable(),
  batch: batchSchema.nullable(),
  faculty: z.array(facultyAssignmentSchema).default([]),
})

export const studentEnrollmentSchema = z.object({
  enrollment_id: z.string().uuid(),
  enrollment_code: z.string().nullable(),
  status: z.string(),
  admission_date: z.string().nullable().optional(),
  start_date: z.string().nullable().optional(),
  expected_end_date: z.string().nullable().optional(),
  course: courseSchema.nullable().optional(),
  branch: branchSchema.nullable(),
  batches: z.array(enrollmentBatchAssignmentSchema).default([]),
})

export const courseListResponseSchema = z.object({
  data: z.object({
    enrollments: z.array(studentEnrollmentSchema),
  }),
})

export const courseDetailSchema = z.object({
  course: courseSchema,
  subjects: z.array(subjectSummarySchema).default([]),
  enrollments: z.array(studentEnrollmentSchema).default([]),
})

export const courseDetailResponseSchema = z.object({
  data: courseDetailSchema,
})

export const batchListItemSchema = z.object({
  assignment_id: z.string().uuid(),
  start_date: z.string(),
  end_date: z.string().nullable(),
  roll_number: z.string().nullable(),
  enrollment_id: z.string().uuid(),
  enrollment_status: z.string(),
  batch: batchSchema.nullable(),
  faculty: z.array(facultyAssignmentSchema).default([]),
})

export const batchListResponseSchema = z.object({
  data: z.object({
    assignments: z.array(batchListItemSchema),
  }),
})

export const batchDetailAssignmentSchema = z.object({
  assignment_id: z.string().uuid(),
  start_date: z.string(),
  end_date: z.string().nullable(),
  roll_number: z.string().nullable(),
  enrollment_id: z.string().uuid(),
})

export const batchDetailSchema = z.object({
  batch: batchSchema,
  course: courseRefSchema.nullable(),
  branch: branchSchema.nullable(),
  assignments: z.array(batchDetailAssignmentSchema).default([]),
  faculty: z.array(facultyAssignmentSchema).default([]),
})

export const batchDetailResponseSchema = z.object({
  data: batchDetailSchema,
})

export const timetableEntrySchema = z.object({
  id: z.string().uuid(),
  batch_id: z.string().uuid(),
  professor_id: z.string().uuid(),
  subject_id: z.string().uuid().nullable(),
  classroom_id: z.string().uuid().nullable(),
  day_of_week: z.number().int(),
  start_time: z.string(),
  end_time: z.string(),
  effective_from: z.string(),
  effective_until: z.string().nullable(),
  status: z.string(),
  faculty: facultyAssignmentSchema.nullable(),
})

export const timetableDataSchema = z.object({
  timetables: z.array(timetableEntrySchema),
  from_date: z.string(),
  to_date: z.string(),
  timezone: z.string(),
})

export const timetableResponseSchema = z.object({
  data: timetableDataSchema,
})

export const lectureItemSchema = dashboardLectureSchema

export const lectureListDataSchema = z.object({
  lectures: z.array(lectureItemSchema),
  from_date: z.string(),
  to_date: z.string(),
  timezone: z.string(),
})

export const lectureListResponseSchema = z.object({
  data: lectureListDataSchema,
})

export const holidayItemSchema = z.object({
  id: z.string().uuid(),
  branch_id: z.string().uuid().nullable(),
  name: z.string(),
  description: z.string().nullable(),
  start_date: z.string(),
  end_date: z.string(),
})

export const holidayListResponseSchema = z.object({
  data: z.object({
    holidays: z.array(holidayItemSchema),
  }),
})
