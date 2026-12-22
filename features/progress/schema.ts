import { z } from "zod"

export const rankingScopeTypeSchema = z.enum(["batch", "branch", "institute"])

export const ownRankingRewardSchema = z.object({
  status: z.string(),
  awarded_at: z.string(),
  confirmed_at: z.string().nullable(),
  distributed_at: z.string().nullable(),
  reward: z.object({
    name: z.string(),
    description: z.string().nullable(),
    value_amount: z.number().nullable(),
    currency: z.string().nullable(),
    scope_type: z.string(),
  }),
})

export const ownRankingEntrySchema = z.object({
  rank: z.number().int().min(1),
  obtained_marks: z.number(),
  maximum_marks: z.number(),
  percentage: z.number(),
  batch_id: z.string().uuid().nullable(),
  branch_id: z.string().uuid().nullable(),
  ranking: z
    .object({
      id: z.string().uuid(),
      scope_type: rankingScopeTypeSchema,
      batch_id: z.string().uuid().nullable(),
      branch_id: z.string().uuid().nullable(),
      participant_count: z.number().int().min(0),
      version: z.number().int().min(1),
      finalized_at: z.string(),
      status: z.string(),
    })
    .nullable(),
  rewards: z.array(ownRankingRewardSchema).default([]),
})

export const leaderboardEntrySchema = z.object({
  rank: z.number().int().min(1),
  obtained_marks: z.number(),
  maximum_marks: z.number(),
  percentage: z.number(),
  student_name: z.string(),
  ranking: z.object({
    scope_type: rankingScopeTypeSchema,
    scope_id: z.string().uuid().nullable(),
    participant_count: z.number().int().min(0),
    version: z.number().int().min(1),
    finalized_at: z.string(),
  }),
})

export const publishedRankingResponseSchema = z.object({
  data: z.object({
    exam: z.object({
      id: z.string().uuid(),
      name: z.string(),
    }),
    own_rankings: z.array(ownRankingEntrySchema),
    leaderboard: z.array(leaderboardEntrySchema).optional(),
  }),
  pagination: z.object({
    total: z.number().int().min(0),
    limit: z.number().int().min(1),
    offset: z.number().int().min(0),
  }),
})

export const studentRewardItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  details: z.object({
    value_amount: z.number().nullable(),
    currency: z.string().nullable(),
    scope_type: z.string(),
  }),
  examination: z.object({
    id: z.string().uuid(),
    title: z.string(),
    exam_type: z.string(),
  }),
  achieved_rank: z.number().int().min(1),
  ranking_scope: z.string(),
  status: z.string(),
  awarded_at: z.string(),
  confirmed_at: z.string().nullable(),
  distributed_at: z.string().nullable(),
})

export const studentRewardsResponseSchema = z.object({
  data: z.object({
    rewards: z.array(studentRewardItemSchema),
  }),
  pagination: z.object({
    total: z.number().int().min(0),
    limit: z.number().int().min(1),
    offset: z.number().int().min(0),
  }),
})

export const ACHIEVEMENT_CONSENT_FIELDS = [
  "name",
  "exam",
  "rank",
  "marks",
  "percentage",
  "achievement_date",
  "course",
  "batch",
  "reward",
  "headline",
] as const

export const achievementConsentFieldSchema = z.enum(ACHIEVEMENT_CONSENT_FIELDS)

/**
 * Matches actual `studentAchievementView` output from `achievements.routes.ts`
 * (uses `type`, `title`, `description`, `examination`, `score`, `publication`, `consent`, `reward`).
 */
export const studentAchievementSchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  examination: z.object({
    id: z.string().uuid(),
    title: z.string(),
    exam_type: z.string(),
  }),
  achieved_rank: z.number().int().min(1),
  score: z.object({
    obtained_marks: z.number(),
    maximum_marks: z.number(),
    percentage: z.number(),
  }),
  ranking_scope: z.string(),
  awarded_at: z.string(),
  achievement_status: z.string(),
  publication_status: z.string(),
  publication: z.object({
    published_at: z.string().nullable(),
    unpublished_at: z.string().nullable(),
    is_featured: z.boolean(),
    display_order: z.number(),
  }),
  consent: z.object({
    status: z.string(),
    permitted_fields: z.array(z.string()),
    granted_at: z.string().nullable(),
    withdrawn_at: z.string().nullable(),
  }),
  reward: z
    .object({
      title: z.string(),
      description: z.string().nullable(),
      value_amount: z.number().nullable(),
      currency: z.string().nullable(),
      status: z.string(),
      awarded_at: z.string(),
      confirmed_at: z.string().nullable(),
      distributed_at: z.string().nullable(),
    })
    .nullable(),
  public_display: z.unknown().nullable(),
  created_at: z.string(),
})

export const achievementHistoryResponseSchema = z.object({
  data: z.object({
    achievements: z.array(studentAchievementSchema),
  }),
  pagination: z.object({
    total: z.number().int().min(0),
    limit: z.number().int().min(1),
    offset: z.number().int().min(0),
  }),
})

export const achievementDetailResponseSchema = z.object({
  data: z.object({
    achievement: studentAchievementSchema,
  }),
})

export const achievementConsentGrantResponseSchema = z.object({
  data: z.object({
    consent: z.record(z.string(), z.unknown()),
  }),
})

export const achievementConsentWithdrawResponseSchema = z.object({
  data: z.object({
    consent: z.record(z.string(), z.unknown()),
  }),
})
