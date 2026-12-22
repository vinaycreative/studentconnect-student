import { http } from "@/lib/http"
import {
  competitiveAttemptReviewResponseSchema,
  examResultDetailResponseSchema,
  examResultsListResponseSchema,
} from "@/features/results/schema"
import type {
  CompetitiveAttemptReviewData,
  ExamResultDetailData,
  ExamResultsFilterParams,
  ExamResultsListData,
} from "@/features/results/types"

export async function getOfficialExamResults(
  instituteId: string,
  filters?: ExamResultsFilterParams,
  signal?: AbortSignal
): Promise<ExamResultsListData> {
  const params: Record<string, string | number> = {}
  if (filters?.course_id) params.course_id = filters.course_id
  if (filters?.subject_id) params.subject_id = filters.subject_id
  if (filters?.exam_type?.trim()) {
    params.exam_type = filters.exam_type.trim().slice(0, 80)
  }
  if (filters?.from_date) params.from_date = filters.from_date
  if (filters?.to_date) params.to_date = filters.to_date
  if (typeof filters?.limit === "number") params.limit = filters.limit
  if (typeof filters?.offset === "number") params.offset = filters.offset

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exam-results`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  const parsed = examResultsListResponseSchema.parse(response.data)
  return {
    results: parsed.data.results,
    pagination: parsed.pagination,
  }
}

export async function getOfficialExamResultDetail(
  instituteId: string,
  examId: string,
  signal?: AbortSignal
): Promise<ExamResultDetailData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exam-results/${encodeURIComponent(examId)}`,
    {
      instituteId,
      signal,
    }
  )
  return examResultDetailResponseSchema.parse(response.data).data
}

export async function getCompetitiveAttemptReview(
  instituteId: string,
  examId: string,
  attemptId: string,
  signal?: AbortSignal
): Promise<CompetitiveAttemptReviewData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}/attempts/${encodeURIComponent(attemptId)}/review`,
    {
      instituteId,
      signal,
    }
  )
  return competitiveAttemptReviewResponseSchema.parse(response.data).data
}
