import { http } from "@/lib/http"
import {
  achievementConsentGrantResponseSchema,
  achievementConsentWithdrawResponseSchema,
  achievementDetailResponseSchema,
  achievementHistoryResponseSchema,
  publishedRankingResponseSchema,
  studentRewardsResponseSchema,
} from "@/features/progress/schema"
import type {
  AchievementConsentField,
  PublishedRankingResponse,
  RankingQueryParams,
  StudentAchievement,
  StudentRewardItem,
} from "@/features/progress/types"

export async function getExamRankings(
  instituteId: string,
  examId: string,
  params?: RankingQueryParams,
  signal?: AbortSignal
): Promise<PublishedRankingResponse> {
  const query: Record<string, string | number> = {}
  if (params?.scope_type) {
    query.scope_type = params.scope_type
    if (params.scope_type !== "institute" && params.scope_id) {
      query.scope_id = params.scope_id
    }
  }
  if (typeof params?.limit === "number") query.limit = params.limit
  if (typeof params?.offset === "number") query.offset = params.offset

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/exams/${encodeURIComponent(examId)}/rankings`,
    {
      params: Object.keys(query).length > 0 ? query : undefined,
      instituteId,
      signal,
    }
  )
  return publishedRankingResponseSchema.parse(response.data)
}

export async function getStudentRewards(
  instituteId: string,
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<{
  rewards: StudentRewardItem[]
  pagination: { total: number; limit: number; offset: number }
}> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/rewards`,
    {
      params: { limit, offset },
      instituteId,
      signal,
    }
  )
  const parsed = studentRewardsResponseSchema.parse(response.data)
  return {
    rewards: parsed.data.rewards,
    pagination: parsed.pagination,
  }
}

export async function getStudentAchievements(
  limit = 50,
  offset = 0,
  signal?: AbortSignal
): Promise<{
  achievements: StudentAchievement[]
  pagination: { total: number; limit: number; offset: number }
}> {
  const response = await http.get("/student/achievements", {
    params: { limit, offset },
    instituteScoped: false,
    signal,
  })
  const parsed = achievementHistoryResponseSchema.parse(response.data)
  return {
    achievements: parsed.data.achievements,
    pagination: parsed.pagination,
  }
}

export async function getStudentAchievementDetail(
  achievementId: string,
  signal?: AbortSignal
): Promise<StudentAchievement> {
  const response = await http.get(
    `/student/achievements/${encodeURIComponent(achievementId)}`,
    {
      instituteScoped: false,
      signal,
    }
  )
  return achievementDetailResponseSchema.parse(response.data).data.achievement
}

export async function grantAchievementConsent(
  achievementId: string,
  fields: AchievementConsentField[]
): Promise<Record<string, unknown>> {
  const response = await http.post(
    `/student/achievements/${encodeURIComponent(achievementId)}/consent`,
    { fields },
    { instituteScoped: false }
  )
  return achievementConsentGrantResponseSchema.parse(response.data).data.consent
}

export async function withdrawAchievementConsent(
  achievementId: string,
  reason?: string
): Promise<Record<string, unknown>> {
  const response = await http.delete(
    `/student/achievements/${encodeURIComponent(achievementId)}/consent`,
    {
      data: reason?.trim() ? { reason: reason.trim().slice(0, 1000) } : {},
      instituteScoped: false,
    }
  )
  return achievementConsentWithdrawResponseSchema.parse(response.data).data
    .consent
}
