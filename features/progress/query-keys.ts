import type { RankingQueryParams } from "@/features/progress/types"

/**
 * Rankings and rewards are institute-scoped and automatically purged on
 * institute switches/logout.
 * Achievements are identity-wide (across eligible memberships) and scoped
 * to `authId` so they remain isolated per student account.
 */
export const progressQueryKeys = {
  instituteRoot: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "progress",
    ] as const,

  examRankings: (
    authId: string | null,
    instituteId: string,
    examId: string,
    params?: RankingQueryParams
  ) =>
    [
      ...progressQueryKeys.instituteRoot(authId, instituteId),
      "rankings",
      examId,
      {
        scope_type: params?.scope_type ?? null,
        scope_id: params?.scope_id ?? null,
        limit: params?.limit ?? 50,
        offset: params?.offset ?? 0,
      },
    ] as const,

  rewards: (
    authId: string | null,
    instituteId: string,
    limit = 50,
    offset = 0
  ) =>
    [
      ...progressQueryKeys.instituteRoot(authId, instituteId),
      "rewards",
      { limit, offset },
    ] as const,

  achievementsRoot: (authId: string | null) =>
    ["student", "identity-scoped", authId ?? "anonymous", "achievements"] as const,

  achievementsList: (authId: string | null, limit = 50, offset = 0) =>
    [
      ...progressQueryKeys.achievementsRoot(authId),
      "list",
      { limit, offset },
    ] as const,

  achievementDetail: (authId: string | null, achievementId: string) =>
    [
      ...progressQueryKeys.achievementsRoot(authId),
      "detail",
      achievementId,
    ] as const,

  academicPerformance: (
    authId: string | null,
    instituteId: string,
    filters?: { course_id?: string; from_date?: string; to_date?: string }
  ) =>
    [
      ...progressQueryKeys.instituteRoot(authId, instituteId),
      "academic-performance",
      {
        course_id: filters?.course_id ?? null,
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
      },
    ] as const,

  coursePerformance: (
    authId: string | null,
    instituteId: string,
    courseId: string,
    filters?: { from_date?: string; to_date?: string }
  ) =>
    [
      ...progressQueryKeys.instituteRoot(authId, instituteId),
      "course-performance",
      courseId,
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
      },
    ] as const,

  subjectPerformance: (
    authId: string | null,
    instituteId: string,
    subjectId: string,
    filters?: { course_id?: string; from_date?: string; to_date?: string }
  ) =>
    [
      ...progressQueryKeys.instituteRoot(authId, instituteId),
      "subject-performance",
      subjectId,
      {
        course_id: filters?.course_id ?? null,
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
      },
    ] as const,
} as const
