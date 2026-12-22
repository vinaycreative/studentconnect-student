import type { ExamResultsFilterParams } from "@/features/results/types"

/**
 * Official Examination Results & Authorized Review query keys.
 * Kept under `"exam-results"` beneath `["student", "institute-scoped", authId, instituteId]`
 * so they remain isolated from practice caches and are purged automatically on
 * institute switches and logout.
 */
export const resultsQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "exam-results",
    ] as const,

  list: (
    authId: string | null,
    instituteId: string,
    filters?: ExamResultsFilterParams
  ) =>
    [
      ...resultsQueryKeys.root(authId, instituteId),
      "list",
      {
        course_id: filters?.course_id ?? null,
        subject_id: filters?.subject_id ?? null,
        exam_type: filters?.exam_type ?? null,
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  detail: (authId: string | null, instituteId: string, examId: string) =>
    [...resultsQueryKeys.root(authId, instituteId), "detail", examId] as const,

  review: (
    authId: string | null,
    instituteId: string,
    examId: string,
    attemptId: string
  ) =>
    [
      ...resultsQueryKeys.root(authId, instituteId),
      "review",
      examId,
      attemptId,
    ] as const,
} as const
