import { z } from "zod"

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

const rawJsonObjectSchema = z.record(z.string(), z.unknown())

export const practiceTestSubjectSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
})

export const practiceTestSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  subjects: z.array(practiceTestSubjectSchema),
  total_questions: z.number().int().min(0),
  maximum_marks: z.number(),
  duration_minutes: z.number().nullable(),
  availability_starts_at: z.string().nullable(),
  availability_ends_at: z.string().nullable(),
  attempt_limit: z.number().int().nullable(),
  remaining_attempts: z.number().int().nullable(),
  attempt_count: z.number().int().min(0),
  personal_best_percentage: z.number().nullable(),
  latest_attempt_percentage: z.number().nullable(),
  status: z.enum(["in_progress", "completed", "unattempted"]),
  eligible_enrollment_count: z.number().int().min(0),
})

export const practicePaginationSchema = z.object({
  total: z.number().int().min(0),
  limit: z.number().int().min(1),
  offset: z.number().int().min(0),
})

export const practiceTestListResponseSchema = z.object({
  data: z.object({
    practice_tests: z.array(practiceTestSchema),
  }),
  pagination: practicePaginationSchema,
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
  academic_exams: z.object({
    name: z.string(),
    purpose: z.literal("practice"),
    result_visibility: z.string(),
    availability_ends_at: z.string().nullable(),
    results_published_at: z.string().nullable(),
    status: z.string(),
  }),
})

export const practiceProgressSchema = z.object({
  practice_test_count: z.number().int().min(0),
  attempt_count: z.number().int().min(0),
  completed_attempt_count: z.number().int().min(0),
  average_percentage: z.number().nullable(),
  accuracy_percentage: z.number().nullable(),
  correct: z.number().nullable(),
  incorrect: z.number().nullable(),
  unanswered: z.number().nullable(),
  recent_attempts: z.array(practiceRecentAttemptSchema).default([]),
})

export const practiceProgressResponseSchema = z.object({
  data: practiceProgressSchema,
})

export const practiceAttemptHistoryItemSchema = z.object({
  id: z.string().uuid(),
  attempt_number: z.number().int().min(1),
  status: z.string(),
  started_at: z.string(),
  deadline_at: z.string().nullable(),
  submitted_at: z.string().nullable(),
  evaluated_at: z.string().nullable(),
  total_questions: z.number().int().min(0),
  attempted_questions: z.number().nullable(),
  correct_answers: z.number().nullable(),
  incorrect_answers: z.number().nullable(),
  unanswered_questions: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  positive_marks: z.number().nullable(),
  negative_marks: z.number().nullable(),
  obtained_marks: z.number().nullable(),
  percentage: z.number().nullable(),
})

export const practiceAttemptHistoryResponseSchema = z.object({
  data: z.object({
    exam: z.object({
      id: z.string().uuid(),
      name: z.string(),
    }),
    attempts: z.array(practiceAttemptHistoryItemSchema),
  }),
})

export const practiceAttemptResultSchema = z.object({
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  percentage: z.number().nullable(),
  correct_answers: z.number().nullable(),
  incorrect_answers: z.number().nullable(),
  unanswered_questions: z.number().nullable(),
  submitted_at: z.string().nullable(),
  evaluated_at: z.string().nullable(),
})

export const practiceAttemptAnswerSchema = z.object({
  selected_option_ids: z.array(z.string().uuid()),
  marked_for_review: z.boolean(),
  version: z.number().int().min(0),
  saved_at: z.string(),
})

export const practiceAttemptOptionSchema = z.object({
  id: z.string().uuid(),
  content: safeJsonObjectSchema,
})

/**
 * Strips review-only answer key fields (`correct_option_ids`, `explanation`,
 * `negative_marks`) from active attempt payloads. Review screens read from
 * the dedicated `GET .../review` endpoint after completion.
 */
export const practiceAttemptQuestionSchema = z.object({
  id: z.string().uuid(),
  order: z.number().int().min(0),
  paper_id: z.string().uuid(),
  type: z.string(),
  content: safeJsonObjectSchema,
  options: z.array(practiceAttemptOptionSchema),
  marks: z.number(),
  answer: practiceAttemptAnswerSchema.nullable(),
})

export const practiceAttemptResponseSchema = z.object({
  data: z.object({
    exam: z.object({
      id: z.string().uuid(),
      name: z.string(),
    }),
    attempt: z.object({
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
      result: practiceAttemptResultSchema.optional(),
    }),
    questions: z.array(practiceAttemptQuestionSchema),
  }),
})

export const practiceAnswerSaveResponseSchema = z.object({
  data: z.object({
    outcome: z.literal("saved"),
    question_id: z.string().uuid(),
    selected_option_ids: z.array(z.string().uuid()),
    marked_for_review: z.boolean(),
    version: z.number().int().min(1),
    saved_at: z.string(),
  }),
})

export const practiceReviewAttemptSchema = z.object({
  id: z.string().uuid(),
  status: z.string(),
  total_questions: z.number().int().min(0),
  attempted_questions: z.number().int().min(0),
  correct_answers: z.number().int().min(0),
  incorrect_answers: z.number().int().min(0),
  unanswered_questions: z.number().int().min(0),
  maximum_marks: z.number(),
  obtained_marks: z.number(),
  percentage: z.number(),
  started_at: z.string(),
  submitted_at: z.string().nullable(),
})

export const practiceReviewQuestionSchema = z.object({
  question_id: z.string().uuid(),
  exam_subject_id: z.string().uuid(),
  question_order: z.number().int().min(0),
  question_type: z.string(),
  content: rawJsonObjectSchema,
  options: z.array(
    z.object({
      id: z.string().uuid(),
      content: rawJsonObjectSchema,
    })
  ),
  correct_option_ids: z.array(z.string().uuid()),
  explanation: rawJsonObjectSchema.nullable(),
  marks: z.number(),
  negative_marks: z.number(),
  answer: z
    .object({
      question_snapshot_id: z.string().uuid(),
      selected_option_ids: z.array(z.string().uuid()),
      evaluation_status: z.string().nullable(),
      awarded_marks: z.number().nullable(),
      marked_for_review: z.boolean(),
    })
    .nullable(),
})

export const practiceReviewResponseSchema = z.object({
  data: z.object({
    exam: z.object({
      id: z.string().uuid(),
      name: z.string(),
    }),
    attempt: practiceReviewAttemptSchema,
    result: practiceReviewAttemptSchema,
    questions: z.array(practiceReviewQuestionSchema),
  }),
})
