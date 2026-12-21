# Rankings, Rewards & Achievements

**Backend source:** `studentconnect-backend` `dev` at `2e40330`.

## Institute-scoped rankings and rewards

These routes require student bearer auth, institute context, and `academic.enabled`. The authenticated profile, enrollment, exam roster, and ownership are resolved server-side.

| Method and route | Query | Response and rules |
| --- | --- | --- |
| `GET /v1/student/institutes/:instituteId/exams/:examId/rankings` | Optional `scope_type=batch\|branch\|institute`; optional `scope_id` required for batch/branch and omitted for institute; `limit` 1–100 (default 50); `offset` ≥0 (default 0) | [`PublishedRankingResponse`](./rankings-rewards-achievements.md#request-and-response-types). Available only for completed, published, non-practice exams with non-private visibility and finalized runs. Leaderboard is present only for `full_leaderboard` visibility. |
| `GET /v1/student/institutes/:instituteId/rewards` | `limit` 1–100 (default 50), `offset` ≥0 (default 0) | [`StudentRewardsResponse`](./rankings-rewards-achievements.md#request-and-response-types); own awards only. |

Practice attempts do not participate in competitive rankings, rewards or formal achievements. Unpublished or ineligible ranking data is not returned. CRM ranking routes are not Student Portal contracts.

## Identity-wide private achievement history

Achievements are identity-wide because one student account can have records at multiple institutes. Reads include records only where the student has authorized eligible institute context. Do not arbitrarily select one profile for a multi-institute identity. History accepts `limit` 1–100 (default 30) and `offset` ≥0 (default 0); it is not institute-filtered by a query parameter.

| Method and route | Query/body | Response and rules |
| --- | --- | --- |
| `GET /v1/student/achievements` | `limit` 1–100 (default 30); `offset` ≥0 | [`AchievementHistoryResponse`](./rankings-rewards-achievements.md#request-and-response-types); private history across eligible memberships, without internal fields. |
| `GET /v1/student/achievements/:achievementId` | UUID path | `{data:{achievement:Achievement}}` only when owned by the authenticated identity and authorized under the owning institute context. |
| `POST /v1/student/achievements/:achievementId/consent` | Strict [`AchievementConsentGrantRequest`](./rankings-rewards-achievements.md#request-and-response-types); nonempty allowlisted fields | `201` [`AchievementConsentGrantResponse`](./rankings-rewards-achievements.md#request-and-response-types). Grant requires eligible academic institute access and existing consent/guardian rules. |
| `DELETE /v1/student/achievements/:achievementId/consent` | Optional body `{ "reason":"..." }` (max 1000 chars) | [`AchievementConsentWithdrawResponse`](./rankings-rewards-achievements.md#request-and-response-types). Ownership-checked withdrawal remains available when institute access is restricted. Guardian-granted consent follows its review restriction. |

Achievements remain private by default. Public visibility requires institute approval and active student consent. Withdrawal removes public visibility without deleting private achievement history or earned rewards. Errors follow backend conventions, including `400 VALIDATION_ERROR`, `401`, `403` context/consent restrictions, `404` inaccessible achievement, `409` consent conflict, and module-specific `500` errors.

## Public institute achievement showcase

Unauthenticated public routes use institute slug/code and only approved, consented, published allowlisted fields.

| Method and route | Query | Response |
| --- | --- | --- |
| `GET /v1/public/institutes/:instituteIdentifier/achievements` | Optional `exam_id` UUID; `limit` 1–50 (default 30); `offset` ≥0 | [`PublicAchievementResponse`](./rankings-rewards-achievements.md#request-and-response-types). |
| `GET /v1/public/institutes/:instituteIdentifier/achievements/featured` | Same | [`PublicAchievementResponse`](./rankings-rewards-achievements.md#request-and-response-types), featured records only. |

Public entries may include consented display name, exam, rank/scope, marks, percentage, achievement date, course, batch, reward description, headline and featured state. Student code, contact information, private/internal IDs, financial information, and photo are excluded. Practice exams, unpublished results, unfinalized rankings, withdrawn consents, and records outside their publication window are excluded. Public responses use no-store cache behavior and are rate-limited. These public routes do not require an institute session.

## Request and response types

The following shapes describe the mounted backend contract for this API group. Dates are serialized strings; fields may be nullable or lifecycle-dependent as shown.

```ts
export type UUID = string;
export type ISODate = string;
export type ISODateTime = string;
export type Money = string;
export type JsonObject = Record<string, unknown>;
export type ApiResponse<T> = { data: T };
export type PaginatedApiResponse<T> = { data: T; pagination: { total: number; limit: number; offset: number } };

export type PublishedRankingResponse = PaginatedApiResponse<{
  exam: { id: UUID; name: string };
  own_rankings: Array<{
    rank: number; obtained_marks: number; maximum_marks: number; percentage: number;
    batch_id: UUID | null; branch_id: UUID | null;
    ranking: { id: UUID; scope_type: "batch" | "branch" | "institute"; batch_id: UUID | null; branch_id: UUID | null; participant_count: number; version: number; finalized_at: ISODateTime; status: string };
    rewards: Array<{ status: string; awarded_at: ISODateTime; confirmed_at: ISODateTime | null; distributed_at: ISODateTime | null; reward: { name: string; description: string | null; value_amount: number | null; currency: string | null; scope_type: string } }>;
  }>;
  leaderboard?: Array<{
    rank: number; obtained_marks: number; maximum_marks: number; percentage: number;
    student_name: string;
    ranking: { scope_type: string; scope_id: UUID | null; participant_count: number; version: number; finalized_at: ISODateTime };
  }>;
}>;

export type StudentRewardsResponse = PaginatedApiResponse<{ rewards: Array<{
  id: UUID; title: string; description: string | null;
  details: { value_amount: number | null; currency: string | null; scope_type: string };
  examination: { id: UUID; title: string; exam_type: string };
  achieved_rank: number; ranking_scope: string; status: string;
  awarded_at: ISODateTime; confirmed_at: ISODateTime | null; distributed_at: ISODateTime | null;
}> }>;

export type Achievement = {
  id: UUID; category: "exam_rank" | "reward_recognition";
  examination: { id: UUID; title: string; exam_type: string };
  achieved_rank: number; score: { obtained_marks: number; maximum_marks: number; percentage: number };
  ranking_scope: string; awarded_at: ISODateTime; achievement_status: string;
  publication_status: string;
  publication: { published_at: ISODateTime | null; unpublished_at: ISODateTime | null; is_featured: boolean; display_order: number };
  consent: { status: string; permitted_fields: string[]; granted_at: ISODateTime | null; withdrawn_at: ISODateTime | null };
  reward: { title: string; description: string | null; value_amount: number | null; currency: string | null; status: string; awarded_at: ISODateTime; confirmed_at: ISODateTime | null; distributed_at: ISODateTime | null } | null;
  public_display: JsonObject | null; created_at: ISODateTime;
};

export type AchievementHistoryResponse = PaginatedApiResponse<{ achievements: Achievement[] }>;

export type AchievementConsentGrantRequest = {
  fields: Array<"name" | "exam" | "rank" | "marks" | "percentage" | "achievement_date" | "course" | "batch" | "reward" | "headline">;
};

export type AchievementConsentGrantResponse = ApiResponse<{ consent: {
  consent_id: UUID; status: string; permitted_fields: string[]; granted_at: ISODateTime;
} }>;

export type AchievementConsentWithdrawResponse = ApiResponse<{ consent: {
  achievement_id: UUID; consent_status: "withdrawn"; public_access_revoked: true;
} }>;

export type PublicAchievement = {
  student_name?: string; exam_name?: string; rank?: number; scope?: string;
  obtained_marks?: number; maximum_marks?: number; percentage?: number;
  achievement_date?: ISODate; course_name?: string; batch_name?: string;
  reward_description?: string; headline?: string; is_featured?: boolean;
};

export type PublicAchievementResponse = ApiResponse<{
  achievements: PublicAchievement[]; total: number; limit: number; offset: number;
}>;
```
