"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  GiftIcon,
  StarIcon,
  TrophyIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDate,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useStudentAchievements,
  useStudentRewards,
} from "@/features/progress/hooks/use-progress-data"
import type {
  AchievementVisibilityFilter,
  RewardsTab,
} from "@/features/progress/types"
import {
  formatRankingScopeLabel,
  formatRewardValue,
  getAchievementPublicationMeta,
  getRewardStatusMeta,
  mapProgressError,
} from "@/features/progress/utils"
import { cn } from "@/lib/utils"

export function RewardsAchievementsView() {
  const searchParams = useSearchParams()
  const initialTab =
    searchParams.get("tab") === "achievements" ? "achievements" : "rewards"
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <RewardsAchievementsContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
      initialTab={initialTab}
    />
  )
}

function RewardsAchievementsContent({
  instituteId,
  isTransitioning,
  timeZone,
  initialTab,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
  initialTab: RewardsTab
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [tab, setTab] = React.useState<RewardsTab>(initialTab)
  const [visibilityFilter, setVisibilityFilter] =
    React.useState<AchievementVisibilityFilter>("all")

  const rewardsQuery = useStudentRewards(instituteId, 50, 0, canQuery)
  const achievementsQuery = useStudentAchievements(50, 0, true)

  const rewards = rewardsQuery.data?.rewards ?? []
  const achievements = React.useMemo(
    () => achievementsQuery.data?.achievements ?? [],
    [achievementsQuery.data?.achievements]
  )

  const publicCount = achievements.filter(
    (a) => getAchievementPublicationMeta(a.publication_status).isPublic
  ).length
  const privateCount = achievements.length - publicCount

  const visibleAchievements = React.useMemo(() => {
    if (visibilityFilter === "all") return achievements
    return achievements.filter((a) => {
      const isPub = getAchievementPublicationMeta(a.publication_status).isPublic
      return visibilityFilter === "public" ? isPub : !isPub
    })
  }, [achievements, visibilityFilter])

  return (
    <div className="space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/progress" className="hover:text-foreground">
          Progress
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">
          Rewards &amp; Achievements
        </span>
      </nav>

      <div className="flex items-start gap-2 lg:flex-col lg:gap-0.5">
        <Link
          href="/progress"
          aria-label="Back to Progress"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
        >
          <ArrowLeftIcon className="size-5" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Rewards &amp; Achievements
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            View earned rewards and manage consent for your personal
            achievements.
          </p>
        </div>
      </div>

      {/* Segmented Toggle matching phone mockup #2 */}
      <div
        role="tablist"
        aria-label="Rewards and achievements"
        className="grid w-full max-w-sm grid-cols-2 rounded-2xl border border-border bg-surface-subtle p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "rewards"}
          onClick={() => setTab("rewards")}
          className={cn(
            "min-h-10 rounded-xl px-4 text-sm font-semibold transition-all",
            tab === "rewards"
              ? "bg-primary text-primary-foreground shadow-xs dark:shadow-none"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Rewards
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "achievements"}
          onClick={() => setTab("achievements")}
          className={cn(
            "min-h-10 rounded-xl px-4 text-sm font-semibold transition-all",
            tab === "achievements"
              ? "bg-primary text-primary-foreground shadow-xs dark:shadow-none"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Achievements
        </button>
      </div>

      {tab === "rewards" ? (
        rewardsQuery.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : rewardsQuery.isError ? (
          <DashboardSectionError
            title={mapProgressError(rewardsQuery.error).title}
            message={mapProgressError(rewardsQuery.error).message}
            retryable={mapProgressError(rewardsQuery.error).retryable}
            onRetry={() => void rewardsQuery.refetch()}
          />
        ) : rewards.length === 0 ? (
          <Card>
            <CardContent className="py-10">
              <DashboardSectionEmpty
                icon={GiftIcon}
                tone="primary"
                title="No rewards earned yet"
                description="Rewards earned from finalized competitive and official examinations will appear here."
              />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {rewards.map((reward) => {
              const statusMeta = getRewardStatusMeta(reward.status)
              const valueLabel = formatRewardValue(
                reward.details.value_amount,
                reward.details.currency
              )
              const awardedDate = formatInstituteDate(
                reward.awarded_at,
                timeZone
              )
              const distributedDate = formatInstituteDate(
                reward.distributed_at,
                timeZone
              )
              return (
                <Card key={reward.id}>
                  <CardContent className="flex items-start justify-between gap-3.5 p-4 sm:items-center sm:p-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div
                        className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground"
                        aria-hidden="true"
                      >
                        <GiftIcon className="size-5.5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate text-[15px] font-bold text-foreground">
                          {reward.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {reward.examination.title}
                        </p>
                        {reward.description ? (
                          <p className="text-xs text-foreground/80">
                            {reward.description}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-muted-foreground tabular-nums">
                          <span>Rank: {reward.achieved_rank}</span>
                          <span>
                            {formatRankingScopeLabel(reward.ranking_scope)}
                          </span>
                          {valueLabel ? (
                            <span className="font-semibold text-foreground">
                              {valueLabel}
                            </span>
                          ) : null}
                          {awardedDate ? (
                            <span>Awarded: {awardedDate}</span>
                          ) : null}
                          {distributedDate ? (
                            <span>Distributed: {distributedDate}</span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant={statusMeta.variant}
                      className="shrink-0 rounded-md px-2.5 py-0.5 text-[11px]"
                    >
                      {statusMeta.label}
                    </Badge>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {/* Achievements Hero Banner matching phone mockup #3 */}
          <div className="flex items-center gap-4 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary-soft to-violet-500/10 p-5">
            <div
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-warning-soft text-warning-soft-foreground"
              aria-hidden="true"
            >
              <TrophyIcon className="size-7" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none text-foreground tabular-nums">
                {achievements.length}
              </p>
              <p className="mt-1 text-sm font-medium text-muted-foreground">
                Achievements Earned
              </p>
            </div>
          </div>

          {/* Public / Private Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `All (${achievements.length})` },
                { id: "public", label: `Public (${publicCount})` },
                { id: "private", label: `Private (${privateCount})` },
              ] as const
            ).map((pill) => {
              const active = visibilityFilter === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setVisibilityFilter(pill.id)}
                  className={cn(
                    "min-h-9 rounded-full border px-4 py-1 text-xs font-semibold tabular-nums transition-all",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle"
                  )}
                >
                  {pill.label}
                </button>
              )
            })}
          </div>

          {achievementsQuery.isLoading ? (
            <DashboardSectionSkeleton rows={3} />
          ) : achievementsQuery.isError ? (
            <DashboardSectionError
              title={mapProgressError(achievementsQuery.error).title}
              message={mapProgressError(achievementsQuery.error).message}
              retryable={mapProgressError(achievementsQuery.error).retryable}
              onRetry={() => void achievementsQuery.refetch()}
            />
          ) : visibleAchievements.length === 0 ? (
            <Card>
              <CardContent className="py-10">
                <DashboardSectionEmpty
                  icon={StarIcon}
                  tone="purple"
                  title="No achievements found"
                  description="Verified examination achievements across your eligible institutes remain private by default until approved and consented."
                />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {visibleAchievements.map((ach) => {
                const pubMeta = getAchievementPublicationMeta(
                  ach.publication_status
                )
                const earnedDate = formatInstituteDate(ach.awarded_at, timeZone)
                return (
                  <Link
                    key={ach.id}
                    href={`/progress/achievements/${encodeURIComponent(ach.id)}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:border-primary/35 dark:shadow-none"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div
                        className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground"
                        aria-hidden="true"
                      >
                        <StarIcon className="size-5.5 fill-current" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-[15px] font-bold text-foreground transition-colors group-hover:text-primary">
                          {ach.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {ach.examination.title}
                        </p>
                        {earnedDate ? (
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            Earned: {earnedDate}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        variant={pubMeta.variant}
                        className="rounded-md px-2.5 py-0.5 text-[11px]"
                      >
                        {pubMeta.label}
                      </Badge>
                      <ChevronRightIcon
                        className="size-4.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
