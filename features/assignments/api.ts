import { http } from "@/lib/http"
import {
  academicAssignmentDetailResponseSchema,
  academicAssignmentListResponseSchema,
  assignmentFileUploadResponseSchema,
  assignmentSubmissionCreateResultSchema,
  assignmentSubmissionDetailResponseSchema,
  assignmentSubmissionListResponseSchema,
  type AssignmentSubmitRequestBody,
} from "@/features/assignments/schema"
import type {
  AcademicAssignment,
  AssignmentFileSummary,
  AssignmentFilterParams,
  AssignmentListData,
  AssignmentSubmissionCreateResult,
  AssignmentSubmissionDetail,
  AssignmentSubmissionSummary,
} from "@/features/assignments/types"

export async function getStudentAssignments(
  instituteId: string,
  filters?: AssignmentFilterParams,
  signal?: AbortSignal
): Promise<AssignmentListData> {
  const params: Record<string, string | number> = {}
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }
  if (filters?.subject_id) {
    params.subject_id = filters.subject_id
  }
  if (filters?.batch_id) {
    params.batch_id = filters.batch_id
  }
  if (filters?.submission_status) {
    params.submission_status = filters.submission_status
  }
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (typeof filters?.limit === "number") {
    params.limit = filters.limit
  }
  if (typeof filters?.offset === "number") {
    params.offset = filters.offset
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-assignments`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  const parsed = academicAssignmentListResponseSchema.parse(response.data)
  return {
    assignments: parsed.data.assignments,
    pagination: parsed.pagination,
  }
}

export async function getStudentAssignmentDetail(
  instituteId: string,
  assignmentId: string,
  signal?: AbortSignal
): Promise<AcademicAssignment> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-assignments/${encodeURIComponent(assignmentId)}`,
    {
      instituteId,
      signal,
    }
  )

  return academicAssignmentDetailResponseSchema.parse(response.data).data
    .assignment
}

export async function getStudentAssignmentSubmissions(
  instituteId: string,
  assignmentId: string,
  signal?: AbortSignal
): Promise<AssignmentSubmissionSummary[]> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-assignments/${encodeURIComponent(assignmentId)}/submissions`,
    {
      instituteId,
      signal,
    }
  )

  return assignmentSubmissionListResponseSchema.parse(response.data).data
    .submissions
}

export async function getStudentAssignmentSubmissionDetail(
  instituteId: string,
  assignmentId: string,
  submissionId: string,
  signal?: AbortSignal
): Promise<AssignmentSubmissionDetail> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-assignments/${encodeURIComponent(assignmentId)}/submissions/${encodeURIComponent(submissionId)}`,
    {
      instituteId,
      signal,
    }
  )

  return assignmentSubmissionDetailResponseSchema.parse(response.data).data
    .submission
}

export async function uploadAssignmentSubmissionFile(
  instituteId: string,
  assignmentId: string,
  enrollmentId: string,
  input: {
    file: File
    normalizedName: string
    mimeType: string
  },
  options?: {
    signal?: AbortSignal
    onProgress?: (percent: number) => void
  }
): Promise<AssignmentFileSummary> {
  const buffer = await input.file.arrayBuffer()

  const response = await http.put(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-assignments/${encodeURIComponent(assignmentId)}/submission-files`,
    buffer,
    {
      params: { enrollment_id: enrollmentId },
      instituteId,
      signal: options?.signal,
      timeout: 120_000,
      headers: {
        "Content-Type": "application/octet-stream",
        "x-file-name": input.normalizedName,
        "x-file-mime-type": input.mimeType,
      },
      transformRequest: [(data) => data],
      onUploadProgress: (progressEvent) => {
        if (!options?.onProgress) {
          return
        }
        const total = progressEvent.total ?? input.file.size
        if (total > 0) {
          const percent = Math.min(
            99,
            Math.max(0, Math.round((progressEvent.loaded / total) * 100))
          )
          options.onProgress(percent)
        }
      },
    }
  )

  options?.onProgress?.(100)
  return assignmentFileUploadResponseSchema.parse(response.data).data.file
}

export async function submitAssignment(
  instituteId: string,
  assignmentId: string,
  body: AssignmentSubmitRequestBody,
  signal?: AbortSignal
): Promise<AssignmentSubmissionCreateResult> {
  const response = await http.post(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-assignments/${encodeURIComponent(assignmentId)}/submissions`,
    body,
    {
      instituteId,
      signal,
    }
  )

  return assignmentSubmissionCreateResultSchema.parse(response.data).data
}
