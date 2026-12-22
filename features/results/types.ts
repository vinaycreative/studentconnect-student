import type { z } from "zod"

import type {
  competitiveAttemptReviewResponseSchema,
  competitiveReviewQuestionSchema,
  examResultDetailEntrySchema,
  examResultDetailResponseSchema,
  examResultsPaginationSchema,
  officialExamResultSchema,
  resultPaperSchema,
} from "@/features/results/schema"

export type OfficialExamResult = z.infer<typeof officialExamResultSchema>
export type ExamResultDetailEntry = z.infer<typeof examResultDetailEntrySchema>
export type ExamResultPaper = z.infer<typeof resultPaperSchema>
export type ExamResultsPagination = z.infer<typeof examResultsPaginationSchema>
export type CompetitiveReviewQuestion = z.infer<
  typeof competitiveReviewQuestionSchema
>
export type CompetitiveAttemptReviewData = z.infer<
  typeof competitiveAttemptReviewResponseSchema
>["data"]

export type ExamResultDetailData = z.infer<
  typeof examResultDetailResponseSchema
>["data"]

export type ExamResultsListData = {
  results: OfficialExamResult[]
  pagination: ExamResultsPagination
}

export type ExamResultsFilterParams = {
  course_id?: string
  subject_id?: string
  exam_type?: string
  from_date?: string
  to_date?: string
  limit?: number
  offset?: number
}

export type ResultsTabId = "all" | "published" | "pending"

export type ResultTypeFilter = "all" | "online_competitive" | "offline"

export type ReviewFilter = "all" | "correct" | "incorrect" | "unanswered"

export type ResultDetailTabId = "overview" | "review" | "analysis"
