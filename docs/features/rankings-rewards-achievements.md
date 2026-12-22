# SP-15 — Rankings, Rewards & Achievements

**Status:** Implemented (Connected to SP-BE-17 student ranking, reward, identity-wide achievement, and consent APIs)
**Builds on:** SP-14 (`docs/features/exam-results-review.md`), SP-11 (`docs/features/examination-discovery.md`)
**API Contract Source:** [`docs/api/rankings-rewards-achievements.md`](../api/rankings-rewards-achievements.md)

## Overview

Implements the student-facing Rankings, Rewards & Achievements module inside the **Progress** navigation group, reusing `lib/http.ts`, `@base-ui/react` dialogs, `StudentAvatar`, and semantic CSS variables.

## Routes

| Route | Component | Scope |
| --- | --- | --- |
| `/progress` | Progress Hub | Navigation hub for Examination Results, Rankings, and Rewards & Achievements. |
| `/progress/rankings` | `RankingsListView` | Institute-scoped published rankings workspace (`All / Published / Pending / Unavailable`), course/scope/search filters, performance summary sidebar, and recent achievements preview. Practice tests strictly excluded. |
| `/progress/rankings/[examId]` | `LeaderboardView` | Scope switcher (`Batch / Branch / Institute`), paginated leaderboard table preserving shared ranks for tied scores, authenticated student highlight, private-leaderboard handling, and `My Performance` tab with rewards. |
| `/progress/rewards` | `RewardsAchievementsView` | `Rewards` (institute-scoped, distinguishing earned/pending from distributed) and `Achievements` (identity-wide across eligible institutes, `All / Public / Private` filter). |
| `/progress/achievements/[achievementId]` | `AchievementDetailView` | Achievement details, clear separation between **consent given** and **institute approval / public publication**, explicit grant dialog (zero preselected fields), and ownership-checked withdraw consent flow (accessible even if an institute membership becomes restricted). |

## API Contract Verification Notes

- Verified directly against `studentconnect-backend` `achievements.routes.ts` and `exam-rankings.routes.ts`:
  - `studentAchievementView` serializes `type` (not `category`), `title`, `description`, `examination`, `score`, `publication`, `consent`, and `reward`.
  - Leaderboard entries expose only `{ rank, obtained_marks, maximum_marks, percentage, student_name, ranking }` — no student code, email, phone, or photo URL is assumed or exposed.
  - Identity-wide achievement routes (`/v1/student/achievements*`) pass `instituteScoped: false` and nest under `["student", "identity-scoped", authId, "achievements", ...]`.
- No backend files were modified.
