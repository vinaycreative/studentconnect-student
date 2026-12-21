import { http } from "@/lib/http"
import {
  studentExamDetailResponseSchema,
  studentExamListResponseSchema,
} from "@/features/exams/schema"
import type {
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
