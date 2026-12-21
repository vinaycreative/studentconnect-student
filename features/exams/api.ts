import { http } from "@/lib/http"
import {
  competitiveAttemptResponseSchema,
  saveExamAnswerResponseSchema,
  studentExamDetailResponseSchema,
  studentExamListResponseSchema,
} from "@/features/exams/schema"
import type {
  CompetitiveAttemptPayload,
  SaveExamAnswerRequest,
  SaveExamAnswerResponse,
  StartCompetitiveAttemptRequest,
  StudentExam,
  StudentExamFilterParams,
  StudentExamListData,
} from "@/features/exams/types"

export async function getStudentExams(
  instituteId: string,
  filters?: StudentExamFilterParams,
  signal?: AbortSignal
): Promise<StudentExamListData> {
  const params: Record<string, string | number> = {}

  if (filters?.type) {
    params.type = filters.type
  }
  if (filters?.purpose) {
    params.purpose = filters.purpose
  }
  if (filters?.exam_type) {
    params.exam_type = filters.exam_type
  }
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }
  if (filters?.subject_id) {
    params.subject_id = filters.subject_id
  }
  if (filters?.batch_id) {
    params.batch_id = filters.batch_id
  }
  if (filters?.status) {
    params.status = filters.status
  }
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (filters?.search?.trim()) {
    params.search = filters.search.trim().slice(0, 100)
  }
  if (typeof filters?.limit === "number") {
    params.limit = filters.limit
  }
  if (typeof filters?.offset === "number") {
    params.offset = filters.offset
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  const parsed = studentExamListResponseSchema.parse(response.data)
  return {
    exams: parsed.data.exams,
    pagination: parsed.pagination,
  }
}

export async function getStudentExamDetail(
  instituteId: string,
  examId: string,
  signal?: AbortSignal
): Promise<StudentExam> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}`,
    {
      instituteId,
      signal,
    }
  )

  return studentExamDetailResponseSchema.parse(response.data).data.exam
}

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

function parseAttemptPayload(
  rawData: unknown,
  headers: unknown
): CompetitiveAttemptPayload {
  const receivedAtMs = Date.now()
  const parsed = competitiveAttemptResponseSchema.parse(rawData).data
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

export async function startOrResumeCompetitiveAttempt(
  instituteId: string,
  examId: string,
  body?: StartCompetitiveAttemptRequest
): Promise<CompetitiveAttemptPayload> {
  const payload = body?.enrollment_id
    ? { enrollment_id: body.enrollment_id }
    : {}

  const response = await http.post(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}/attempts`,
    payload,
    { instituteId }
  )

  return parseAttemptPayload(response.data, response.headers)
}

export async function getCompetitiveAttempt(
  instituteId: string,
  examId: string,
  attemptId: string,
  signal?: AbortSignal
): Promise<CompetitiveAttemptPayload> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}/attempts/${encodeURIComponent(attemptId)}`,
    {
      instituteId,
      signal,
    }
  )

  return parseAttemptPayload(response.data, response.headers)
}

export async function saveCompetitiveAttemptAnswer(
  instituteId: string,
  examId: string,
  attemptId: string,
  questionId: string,
  input: SaveExamAnswerRequest
): Promise<SaveExamAnswerResponse> {
  const response = await http.put(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`,
    {
      expected_version: input.expected_version,
      selected_option_ids: input.selected_option_ids.slice(0, 10),
      marked_for_review: input.marked_for_review,
    },
    { instituteId }
  )

  return saveExamAnswerResponseSchema.parse(response.data).data
}

export async function submitCompetitiveAttempt(
  instituteId: string,
  examId: string,
  attemptId: string
): Promise<CompetitiveAttemptPayload> {
  const response = await http.post(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}/attempts/${encodeURIComponent(attemptId)}/submit`,
    undefined,
    { instituteId }
  )

  return parseAttemptPayload(response.data, response.headers)
}
