import { z } from "zod"

export const examAvailabilityStatusSchema = z.enum([
  "upcoming",
  "available",
  "in_progress",
  "completed",
  "missed",
  "cancelled",
])

export const examinationTypeSchema = z.enum(["offline", "online_competitive"])

export const examDeliveryModeSchema = z.enum(["offline", "online"])

export const examCourseRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

export const examBatchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  course_id: z.string().uuid(),
  branch_id: z.string().uuid().nullable(),
})

export const examSubjectRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string().nullable(),
  name: z.string(),
})

export const studentExamPaperSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  subject_id: z.string().uuid().nullable(),
  subject: examSubjectRefSchema.nullable(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  duration_minutes: z.number().nullable(),
  maximum_marks: z.number(),
  instructions: z.string().nullable(),
})

export const studentExamParticipationSchema = z.object({
  enrollment_id: z.string().uuid(),
  course_id: z.string().uuid().nullable(),
  batch_id: z.string().uuid().nullable(),
  status: z.string(),
  papers: z.array(
    z.object({
      exam_subject_id: z.string().uuid(),
      attendance_status: z.string(),
    })
  ),
})

/**
 * Strict student-facing examination schema aligned with SP-BE-13
 * (`GET /v1/student/institutes/:instituteId/exams` and `/:examId`).
 * Unknown/internal fields (question snapshots, answer keys, etc.) are stripped.
 */
export const studentExamSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  exam_type: z.string(),
  examination_type: examinationTypeSchema,
  purpose: z.string(),
  delivery_mode: examDeliveryModeSchema,
  status: z.string(),
  availability_status: examAvailabilityStatusSchema,
  start_date: z.string(),
  end_date: z.string(),
  scheduled_start_at: z.string().nullable(),
  scheduled_end_at: z.string().nullable(),
  duration_minutes: z.number().nullable(),
  maximum_marks: z.number(),
  total_questions: z.number().nullable(),
  marking: z.object({
    positive_marks: z.number().nullable(),
    negative_marks: z.number().nullable(),
  }),
  submission_requirements: z.string(),
  courses: z.array(examCourseRefSchema),
  batches: z.array(examBatchRefSchema),
  subjects: z.array(examSubjectRefSchema),
  papers: z.array(studentExamPaperSchema),
  participant_count: z.number(),
  participation_status: z.string(),
  participation: z.array(studentExamParticipationSchema),
  attempt_availability: z.object({
    available: z.boolean(),
    status: z.string(),
    attempts_used: z.number(),
    attempts_remaining: z.number().nullable(),
    maximum_attempts_per_enrollment: z.number().nullable(),
  }),
  result: z.object({
    published: z.boolean(),
    published_at: z.string().nullable(),
  }),
})

export const studentExamPaginationSchema = z.object({
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
})

export const studentExamListResponseSchema = z.object({
  data: z.object({
    exams: z.array(studentExamSchema),
  }),
  pagination: studentExamPaginationSchema,
})

export const studentExamDetailResponseSchema = z.object({
  data: z.object({
    exam: studentExamSchema,
  }),
})
