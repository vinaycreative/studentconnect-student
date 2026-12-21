import type { z } from "zod"

import type {
  practiceAttemptHistoryItemSchema,
  practicePaginationSchema,
  practiceProgressSchema,
  practiceRecentAttemptSchema,
  practiceReviewAttemptSchema,
  practiceReviewQuestionSchema,
  practiceTestSchema,
} from "@/features/practice/schema"

export type PracticeTestStatus = "in_progress" | "completed" | "unattempted"

export type PracticeTabId = "all" | "unattempted" | "in_progress" | "completed"

export type PracticeReviewFilter = "all" | "correct" | "incorrect" | "unanswered"

export type PracticeTest = z.infer<typeof practiceTestSchema>
export type PracticePagination = z.infer<typeof practicePaginationSchema>
export type PracticeProgress = z.infer<typeof practiceProgressSchema>
export type PracticeRecentAttempt = z.infer<typeof practiceRecentAttemptSchema>
export type PracticeAttemptHistoryItem = z.infer<
  typeof practiceAttemptHistoryItemSchema
>
export type PracticeReviewAttempt = z.infer<typeof practiceReviewAttemptSchema>
export type PracticeReviewQuestion = z.infer<typeof practiceReviewQuestionSchema>

export type PracticeTestListData = {
  practiceTests: PracticeTest[]
  pagination: PracticePagination
}

export type PracticeAttemptHistoryData = {
  exam: {
    id: string
    name: string
  }
  attempts: PracticeAttemptHistoryItem[]
}

export type PracticeReviewData = {
  exam: {
    id: string
    name: string
  }
  attempt: PracticeReviewAttempt
  result: PracticeReviewAttempt
  questions: PracticeReviewQuestion[]
}

export type PracticeListFilterParams = {
  subject_id?: string
  search?: string
  status?: "available" | "in_progress" | "completed" | "unattempted"
  limit?: number
  offset?: number
}

export type PracticeTabCounts = Record<PracticeTabId, number>
