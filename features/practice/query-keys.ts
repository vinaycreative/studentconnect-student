import type { PracticeListFilterParams } from "@/features/practice/types"

/**
 * Practice query keys live under a dedicated `"practice"` branch under
 * `["student", "institute-scoped", authId, instituteId]` so they are:
 *  - strictly isolated from competitive examination cache entries (`"exams"`)
 *  - automatically canceled and purged on institute switches and logout.
 */
export const practiceQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "practice",
    ] as const,

  list: (
    authId: string | null,
    instituteId: string,
    filters?: PracticeListFilterParams
  ) =>
    [
      ...practiceQueryKeys.root(authId, instituteId),
      "list",
      {
        subject_id: filters?.subject_id ?? null,
        search: filters?.search?.trim() || null,
        status: filters?.status ?? null,
        limit: filters?.limit ?? 20,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  progress: (authId: string | null, instituteId: string) =>
    [...practiceQueryKeys.root(authId, instituteId), "progress"] as const,

  history: (authId: string | null, instituteId: string, testId: string) =>
    [
      ...practiceQueryKeys.root(authId, instituteId),
      "history",
      testId,
    ] as const,

  attempt: (
    authId: string | null,
    instituteId: string,
    testId: string,
    attemptId: string
  ) =>
    [
      ...practiceQueryKeys.root(authId, instituteId),
      "attempt",
      testId,
      attemptId,
    ] as const,

  review: (
    authId: string | null,
    instituteId: string,
    testId: string,
    attemptId: string
  ) =>
    [
      ...practiceQueryKeys.root(authId, instituteId),
      "review",
      testId,
      attemptId,
    ] as const,
} as const
