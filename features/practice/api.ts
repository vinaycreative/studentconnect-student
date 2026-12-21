import { http } from "@/lib/http"
import type {
  CompetitiveAttemptPayload,
  SaveExamAnswerRequest,
  SaveExamAnswerResponse,
  StartCompetitiveAttemptRequest,
} from "@/features/exams/types"
import {
  practiceAnswerSaveResponseSchema,
  practiceAttemptHistoryResponseSchema,
  practiceAttemptResponseSchema,
  practiceProgressResponseSchema,
  practiceReviewResponseSchema,
  practiceTestListResponseSchema,
} from "@/features/practice/schema"
import type {
  PracticeAttemptHistoryData,
  PracticeListFilterParams,
  PracticeProgress,
  PracticeReviewData,
  PracticeTestListData,
} from "@/features/practice/types"

function measureServerClockOffsetMs(
  headers: unknown,
  attempt: { status: string; deadline_at: string | null; remaining_seconds: number },
  receivedAtMs: number
): number {
  if (headers && typeof headers === "object") {
    const record = headers as Record<string, unknown>
    const dateHeader =
      typeof record.date === "string"
        ? record.date
        : typeof record.Date === "string"
          ? record.Date
          : null
    if (dateHeader) {
      const serverDateMs = Date.parse(dateHeader)
      if (!Number.isNaN(serverDateMs)) {
        return serverDateMs - receivedAtMs
      }
    }
  }

  if (attempt.status === "in_progress" && attempt.deadline_at) {
    const deadlineMs = Date.parse(attempt.deadline_at)
    if (!Number.isNaN(deadlineMs)) {
      const serverNowEstimate = deadlineMs - attempt.remaining_seconds * 1000
      return serverNowEstimate - receivedAtMs
    }
  }

  return 0
}

function parsePracticeAttemptPayload(
  rawData: unknown,
  headers: unknown
): CompetitiveAttemptPayload {
  const receivedAtMs = Date.now()
  const parsed = practiceAttemptResponseSchema.parse(rawData).data
  const serverClockOffsetMs = measureServerClockOffsetMs(
    headers,
    parsed.attempt,
    receivedAtMs
  )
  return {
    ...parsed,
    serverClockOffsetMs,
    receivedAtMs,
  }
}

export async function getPracticeTests(
  instituteId: string,
  filters?: PracticeListFilterParams,
  signal?: AbortSignal
): Promise<PracticeTestListData> {
  const params: Record<string, string | number> = {}
  if (filters?.subject_id) {
    params.subject_id = filters.subject_id
  }
  if (filters?.search?.trim()) {
    params.search = filters.search.trim().slice(0, 100)
  }
  if (filters?.status) {
    params.status = filters.status
  }
  if (typeof filters?.limit === "number") {
    params.limit = filters.limit
  }
  if (typeof filters?.offset === "number") {
    params.offset = filters.offset
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  const parsed = practiceTestListResponseSchema.parse(response.data)
  return {
    practiceTests: parsed.data.practice_tests,
    pagination: parsed.pagination,
  }
}

export async function getPracticeProgress(
  instituteId: string,
  signal?: AbortSignal
): Promise<PracticeProgress> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-progress`,
    {
      instituteId,
      signal,
    }
  )
  return practiceProgressResponseSchema.parse(response.data).data
}

export async function getPracticeAttemptHistory(
  instituteId: string,
  testId: string,
  signal?: AbortSignal
): Promise<PracticeAttemptHistoryData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests/${encodeURIComponent(testId)}/attempts`,
    {
      instituteId,
      signal,
    }
  )
  return practiceAttemptHistoryResponseSchema.parse(response.data).data
}

export async function startOrResumePracticeAttempt(
  instituteId: string,
  testId: string,
  body?: StartCompetitiveAttemptRequest
): Promise<CompetitiveAttemptPayload> {
  const payload = body?.enrollment_id
    ? { enrollment_id: body.enrollment_id }
    : {}

  const response = await http.post(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests/${encodeURIComponent(testId)}/attempts`,
    payload,
    { instituteId }
  )

  return parsePracticeAttemptPayload(response.data, response.headers)
}

export async function getPracticeAttempt(
  instituteId: string,
  testId: string,
  attemptId: string,
  signal?: AbortSignal
): Promise<CompetitiveAttemptPayload> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attemptId)}`,
    {
      instituteId,
      signal,
    }
  )

  return parsePracticeAttemptPayload(response.data, response.headers)
}

export async function savePracticeAttemptAnswer(
  instituteId: string,
  testId: string,
  attemptId: string,
  questionId: string,
  input: SaveExamAnswerRequest
): Promise<SaveExamAnswerResponse> {
  const response = await http.put(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`,
    {
      expected_version: input.expected_version,
      selected_option_ids: input.selected_option_ids.slice(0, 10),
      marked_for_review: input.marked_for_review,
    },
    { instituteId }
  )

  return practiceAnswerSaveResponseSchema.parse(response.data).data
}

export async function submitPracticeAttempt(
  instituteId: string,
  testId: string,
  attemptId: string
): Promise<CompetitiveAttemptPayload> {
  const response = await http.post(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attemptId)}/submit`,
    undefined,
    { instituteId }
  )

  return parsePracticeAttemptPayload(response.data, response.headers)
}

export async function getPracticeAttemptReview(
  instituteId: string,
  testId: string,
  attemptId: string,
  signal?: AbortSignal
): Promise<PracticeReviewData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/practice-tests/${encodeURIComponent(testId)}/attempts/${encodeURIComponent(attemptId)}/review`,
    {
      instituteId,
      signal,
    }
  )

  return practiceReviewResponseSchema.parse(response.data).data
}
