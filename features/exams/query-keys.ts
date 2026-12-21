import type { StudentExamFilterParams } from "@/features/exams/types"

/**
 * All Examination Discovery query keys nest under
 * `["student", "institute-scoped", authId, instituteId]` so `selectInstitute()`
 * and logout automatically cancel and purge cached exam data.
 */
export const examsQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "exams",
    ] as const,

  list: (
    authId: string | null,
    instituteId: string,
    filters?: StudentExamFilterParams
  ) =>
    [
      ...examsQueryKeys.root(authId, instituteId),
      "list",
      {
        type: filters?.type ?? null,
        purpose: filters?.purpose ?? null,
        exam_type: filters?.exam_type ?? null,
        course_id: filters?.course_id ?? null,
        subject_id: filters?.subject_id ?? null,
        batch_id: filters?.batch_id ?? null,
        status: filters?.status ?? null,
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        search: filters?.search?.trim() || null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  detail: (authId: string | null, instituteId: string, examId: string) =>
    [...examsQueryKeys.root(authId, instituteId), "detail", examId] as const,

  attempt: (
    authId: string | null,
    instituteId: string,
    examId: string,
    attemptId: string
  ) =>
    [
      ...examsQueryKeys.root(authId, instituteId),
      "attempt",
      examId,
      attemptId,
    ] as const,
} as const
