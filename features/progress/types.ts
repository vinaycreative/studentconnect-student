import type { z } from "zod"

import type {
  achievementConsentFieldSchema,
  leaderboardEntrySchema,
  ownRankingEntrySchema,
  publishedRankingResponseSchema,
  rankingScopeTypeSchema,
  studentAchievementSchema,
  studentRewardItemSchema,
} from "@/features/progress/schema"

export type RankingScopeType = z.infer<typeof rankingScopeTypeSchema>
export type OwnRankingEntry = z.infer<typeof ownRankingEntrySchema>
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>
export type PublishedRankingData = z.infer<
  typeof publishedRankingResponseSchema
>["data"]
export type PublishedRankingResponse = z.infer<
  typeof publishedRankingResponseSchema
>
export type StudentRewardItem = z.infer<typeof studentRewardItemSchema>
export type StudentAchievement = z.infer<typeof studentAchievementSchema>
export type AchievementConsentField = z.infer<
  typeof achievementConsentFieldSchema
>

export type RankingQueryParams = {
  scope_type?: RankingScopeType
  scope_id?: string
  limit?: number
  offset?: number
}

export type RankingsFilterTab = "all" | "published" | "pending" | "unavailable"
export type RewardsTab = "rewards" | "achievements"
export type AchievementVisibilityFilter = "all" | "public" | "private"
