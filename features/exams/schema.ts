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

/* -------------------------------------------------------------------------- */
/* SP-BE-14 — Online Competitive Examination Attempt Lifecycle                */
/* -------------------------------------------------------------------------- */

const PRIVATE_QUESTION_KEYS = new Set([
  "correct",
  "correct_option_ids",
  "correct_answer",
  "correct_answers",
  "is_correct",
  "answer_key",
  "explanation",
  "solution",
])

function stripPrivateQuestionKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripPrivateQuestionKeys)
  }
  if (!value || typeof value !== "object") {
    return value
  }
  const output: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (!PRIVATE_QUESTION_KEYS.has(key.toLowerCase())) {
      output[key] = stripPrivateQuestionKeys(child)
    }
  }
  return output
}

const safeJsonObjectSchema = z
  .record(z.string(), z.unknown())
  .transform((obj) => stripPrivateQuestionKeys(obj) as Record<string, unknown>)

export const competitiveAttemptResultSchema = z.object({
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  percentage: z.number().nullable(),
  correct_answers: z.number().nullable(),
  incorrect_answers: z.number().nullable(),
  unanswered_questions: z.number().nullable(),
  submitted_at: z.string().nullable(),
  evaluated_at: z.string().nullable(),
})

export const competitiveAttemptAnswerSchema = z.object({
  selected_option_ids: z.array(z.string().uuid()),
  marked_for_review: z.boolean(),
  version: z.number().int().min(0),
  saved_at: z.string(),
})

export const competitiveAttemptOptionSchema = z.object({
  id: z.string().uuid(),
  content: safeJsonObjectSchema,
})

/**
 * Strips optional review-only fields (`correct_option_ids`, `explanation`,
 * `negative_marks`) so sensitive answer data is never stored or exposed
 * in the active attempt workspace.
 */
export const competitiveAttemptQuestionSchema = z.object({
  id: z.string().uuid(),
  order: z.number().int().min(0),
  paper_id: z.string().uuid(),
  type: z.string(),
  content: safeJsonObjectSchema,
  options: z.array(competitiveAttemptOptionSchema),
  marks: z.number(),
  answer: competitiveAttemptAnswerSchema.nullable(),
})

export const competitiveAttemptSchema = z.object({
  id: z.string().uuid(),
  exam_id: z.string().uuid(),
  enrollment_id: z.string().uuid(),
  attempt_number: z.number().int().min(1),
  status: z.string(),
  started_at: z.string(),
  deadline_at: z.string().nullable(),
  remaining_seconds: z.number().min(0),
  progress: z.object({
    total_questions: z.number().int().min(0),
    answered_questions: z.number().int().min(0),
    marked_for_review: z.number().int().min(0),
  }),
  result: competitiveAttemptResultSchema.optional(),
})

export const competitiveAttemptPayloadSchema = z.object({
  attempt: competitiveAttemptSchema,
  exam: z.object({
    id: z.string().uuid(),
    name: z.string(),
  }),
  questions: z.array(competitiveAttemptQuestionSchema),
})

/**
 * Strictly ignores the outer `finalization` object on `POST .../submit` so
 * score visibility is governed solely by backend-gated `data.attempt.result`.
 */
export const competitiveAttemptResponseSchema = z.object({
  data: competitiveAttemptPayloadSchema,
})

export const saveExamAnswerResponseSchema = z.object({
  data: z.object({
    outcome: z.literal("saved"),
    question_id: z.string().uuid(),
    selected_option_ids: z.array(z.string().uuid()),
    marked_for_review: z.boolean(),
    version: z.number().int().min(1),
    saved_at: z.string(),
  }),
})
