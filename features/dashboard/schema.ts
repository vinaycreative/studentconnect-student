import { z } from "zod"

export const practiceTestSubjectSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
})

export const practiceTestItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable().optional(),
  subjects: z.array(practiceTestSubjectSchema),
  total_questions: z.number(),
  maximum_marks: z.number(),
  duration_minutes: z.number().nullable(),
  availability_starts_at: z.string().nullable(),
  availability_ends_at: z.string().nullable(),
  attempt_limit: z.number().nullable(),
  remaining_attempts: z.number().nullable(),
  attempt_count: z.number(),
  personal_best_percentage: z.number().nullable(),
  latest_attempt_percentage: z.number().nullable(),
  status: z.enum(["unattempted", "in_progress", "completed"]),
  eligible_enrollment_count: z.number().optional(),
})

export const practiceTestsResponseSchema = z.object({
  data: z.object({
    practice_tests: z.array(practiceTestItemSchema),
  }),
  pagination: z
    .object({
      total: z.number(),
      limit: z.number(),
      offset: z.number(),
    })
    .optional(),
})

export const practiceRecentAttemptSchema = z.object({
  exam_id: z.string().uuid(),
  status: z.string(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  correct_answers: z.number().nullable(),
  incorrect_answers: z.number().nullable(),
  unanswered_questions: z.number().nullable(),
  percentage: z.number().nullable(),
  submitted_at: z.string().nullable(),
  created_at: z.string(),
  academic_exams: z
    .object({
      name: z.string(),
      purpose: z.string(),
      result_visibility: z.string().optional(),
      availability_ends_at: z.string().nullable().optional(),
      results_published_at: z.string().nullable().optional(),
      status: z.string().optional(),
    })
    .nullable()
    .optional(),
})

export const practiceProgressSchema = z.object({
  practice_test_count: z.number(),
  attempt_count: z.number(),
  completed_attempt_count: z.number(),
  average_percentage: z.number().nullable(),
  accuracy_percentage: z.number().nullable(),
  correct: z.number(),
  incorrect: z.number(),
  unanswered: z.number(),
  recent_attempts: z.array(practiceRecentAttemptSchema).default([]),
})

export const practiceProgressResponseSchema = z.object({
  data: practiceProgressSchema,
})

export const studentNotificationActionDataSchema = z
  .object({
    resource_type: z.string().optional(),
    resource_id: z.string().optional(),
    action: z.string().optional(),
  })
  .nullable()
  .optional()

export const studentNotificationSchema = z.object({
  id: z.string().uuid(),
  institute_id: z.string().uuid(),
  notification_type: z.string(),
  title: z.string(),
  message: z.string(),
  action_data: studentNotificationActionDataSchema,
  read_at: z.string().nullable(),
  created_at: z.string(),
  expires_at: z.string().nullable(),
})

export const studentNotificationsResponseSchema = z.object({
  data: z.object({
    notifications: z.array(studentNotificationSchema),
  }),
  pagination: z
    .object({
      total: z.number(),
      limit: z.number(),
      offset: z.number(),
    })
    .optional(),
})
