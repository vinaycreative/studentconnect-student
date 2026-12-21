import type { AssignmentFilterParams } from "@/features/assignments/types"

/**
 * All Assignment & Submission query keys nest under
 * `["student", "institute-scoped", authId, instituteId]` so `selectInstitute()`
 * and logout automatically cancel and purge them.
 */
export const assignmentsQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "assignments",
    ] as const,

  list: (
    authId: string | null,
    instituteId: string,
    filters?: AssignmentFilterParams
  ) =>
    [
      ...assignmentsQueryKeys.root(authId, instituteId),
      "list",
      {
        course_id: filters?.course_id ?? null,
        subject_id: filters?.subject_id ?? null,
        batch_id: filters?.batch_id ?? null,
        submission_status: filters?.submission_status ?? null,
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        limit: filters?.limit ?? 100,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  detail: (
    authId: string | null,
    instituteId: string,
    assignmentId: string
  ) =>
    [
      ...assignmentsQueryKeys.root(authId, instituteId),
      "detail",
      assignmentId,
    ] as const,

  submissions: (
    authId: string | null,
    instituteId: string,
    assignmentId: string
  ) =>
    [
      ...assignmentsQueryKeys.root(authId, instituteId),
      "detail",
      assignmentId,
      "submissions",
    ] as const,

  submissionDetail: (
    authId: string | null,
    instituteId: string,
    assignmentId: string,
    submissionId: string
  ) =>
    [
      ...assignmentsQueryKeys.root(authId, instituteId),
      "detail",
      assignmentId,
      "submissions",
      submissionId,
    ] as const,
} as const
