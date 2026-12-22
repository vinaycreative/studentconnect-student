import { z } from "zod"

export const resultCourseRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

export const resultBatchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  course_id: z.string().uuid().optional(),
  branch_id: z.string().uuid().nullable().optional(),
})

export const resultPaperSchema = z.object({
  subject_id: z.string().uuid().nullable(),
  title: z.string(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  outcome: z.string(),
})

export const resultAttemptSummarySchema = z.object({
  status: z.string(),
  started_at: z.string(),
  deadline_at: z.string().nullable().optional(),
  submitted_at: z.string().nullable(),
  evaluated_at: z.string().nullable(),
  total_questions: z.number().nullable(),
  attempted_questions: z.number().nullable(),
  correct_answers: z.number().nullable(),
  incorrect_answers: z.number().nullable(),
  unanswered_questions: z.number().nullable(),
})

export const officialExamResultSchema = z.object({
  id: z.string(),
  exam_id: z.string().uuid(),
  enrollment_id: z.string().uuid(),
  attempt_id: z.string().uuid().optional(),
  attempt_number: z.number().int().min(1).optional(),
  title: z.string(),
  examination_type: z.enum(["offline", "online_competitive"]),
  exam_type: z.string(),
  course_id: z.string().uuid().nullable(),
  course: resultCourseRefSchema.nullable(),
  batch: resultBatchRefSchema.nullable(),
  subject_id: z.string().uuid().nullable(),
  examination_date: z.string(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  percentage: z.number().nullable(),
  grade: z.string().nullable(),
  result_status: z.string().nullable(),
  publication_status: z.string(),
  published_at: z.string().nullable(),
  papers: z.array(resultPaperSchema).optional(),
  attempt_summary: resultAttemptSummarySchema.optional(),
})

export const examResultsPaginationSchema = z.object({
  total: z.number().int().min(0),
  limit: z.number().int().min(1),
  offset: z.number().int().min(0),
})

export const examResultsListResponseSchema = z.object({
  data: z.object({
    results: z.array(officialExamResultSchema),
  }),
  pagination: examResultsPaginationSchema,
})

export const examResultDetailEntrySchema = z.object({
  enrollment_id: z.string().uuid(),
  attempt_id: z.string().uuid().optional(),
  attempt_number: z.number().int().min(1).optional(),
  course_id: z.string().uuid().nullable(),
  course: resultCourseRefSchema.nullable(),
  batch: resultBatchRefSchema.nullable(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  percentage: z.number().nullable(),
  grade: z.string().nullable(),
  result_status: z.string().nullable(),
  publication_status: z.string(),
  published_at: z.string().nullable(),
  attempt_summary: resultAttemptSummarySchema.optional(),
  papers: z.array(resultPaperSchema),
})

export const examResultDetailResponseSchema = z.object({
  data: z.object({
    examination: z.object({
      id: z.string().uuid(),
      title: z.string(),
      exam_type: z.string(),
      examination_date: z.string(),
    }),
    results: z.array(examResultDetailEntrySchema),
  }),
})

/* -------------------------------------------------------------------------- */
/* Authorized Competitive Examination Answer Review                           */
/* (`GET /v1/student/institutes/:id/exams/:examId/attempts/:attemptId/review`)*/
/* -------------------------------------------------------------------------- */

const rawJsonObjectSchema = z.record(z.string(), z.unknown())

export const competitiveReviewQuestionSchema = z.object({
  id: z.string().uuid(),
  order: z.number().int().min(0),
  paper_id: z.string().uuid(),
  type: z.string(),
  content: rawJsonObjectSchema,
  options: z.array(
    z.object({
      id: z.string().uuid(),
      content: rawJsonObjectSchema,
    })
  ),
  marks: z.number(),
  negative_marks: z.number().optional(),
  correct_option_ids: z.array(z.string().uuid()),
  explanation: rawJsonObjectSchema.nullable().optional(),
  answer: z
    .object({
      selected_option_ids: z.array(z.string().uuid()),
      marked_for_review: z.boolean(),
      version: z.number().int().min(0),
      saved_at: z.string(),
    })
    .nullable(),
})

export const competitiveAttemptReviewResponseSchema = z.object({
  data: z.object({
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
      result: z
        .object({
          obtained_marks: z.number().nullable(),
          maximum_marks: z.number().nullable(),
          percentage: z.number().nullable(),
          correct_answers: z.number().nullable(),
          incorrect_answers: z.number().nullable(),
          unanswered_questions: z.number().nullable(),
          submitted_at: z.string().nullable(),
          evaluated_at: z.string().nullable(),
        })
        .optional(),
    }),
    exam: z.object({
      id: z.string().uuid(),
      name: z.string(),
    }),
    questions: z.array(competitiveReviewQuestionSchema),
  }),
})
