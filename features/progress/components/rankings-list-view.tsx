"use client"

import * as React from "react"
import Link from "next/link"
import { useQueries } from "@tanstack/react-query"
import {
  ArrowLeftIcon,
  AwardIcon,
  CalendarIcon,
  ChevronRightIcon,
  MedalIcon,
  RefreshCwIcon,
  SearchIcon,
  StarIcon,
  TrendingUpIcon,
  TrophyIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDate,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { useStudentExams } from "@/features/exams/hooks/use-exams-data"
import type { StudentExam } from "@/features/exams/types"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { getExamRankings } from "@/features/progress/api"
import { useStudentAchievements } from "@/features/progress/hooks/use-progress-data"
import { progressQueryKeys } from "@/features/progress/query-keys"
import type {
  OwnRankingEntry,
  RankingScopeType,
  RankingsFilterTab,
} from "@/features/progress/types"
import {
  formatRankingScopeLabel,
  getAchievementPublicationMeta,
} from "@/features/progress/utils"
import { cn } from "@/lib/utils"

type ExamRankingListItem = {
  exam: StudentExam
  status: "published" | "pending" | "unavailable"
  ownRankings: OwnRankingEntry[]
  primaryRanking: OwnRankingEntry | null
}

export function RankingsListView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <RankingsListContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function RankingsListContent({
  instituteId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
}) {
  const { isAuthenticated, authId } = useStudentAuth()
  const canQuery = Boolean(instituteId) && !isTransitioning

  const [activeTab, setActiveTab] = React.useState<RankingsFilterTab>("all")
  const [courseId, setCourseId] = React.useState("")
  const [scopeFilter, setScopeFilter] = React.useState<"all" | RankingScopeType>(
    "all"
  )
  const [searchInput, setSearchInput] = React.useState("")

  // Practice tests are strictly excluded from competitive rankings
  const examsQuery = useStudentExams(
    instituteId,
    { status: "completed", limit: 100, offset: 0 },
    canQuery
  )
  const achievementsQuery = useStudentAchievements(10, 0, canQuery)

  const eligibleExams = React.useMemo(
    () =>
      (examsQuery.data?.exams ?? []).filter(
        (exam) => exam.purpose !== "practice"
      ),
    [examsQuery.data?.exams]
  )

  const rankingQueries = useQueries({
    queries: eligibleExams.map((exam) => ({
      queryKey: progressQueryKeys.examRankings(authId, instituteId, exam.id, {
        limit: 1,
        offset: 0,
      }),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getExamRankings(instituteId, exam.id, { limit: 1, offset: 0 }, signal),
      enabled:
        isAuthenticated && canQuery && exam.result.published,
      staleTime: 30_000,
      retry: false,
    })),
  })

  const items: ExamRankingListItem[] = React.useMemo(() => {
    return eligibleExams.map((exam, index) => {
      const q = rankingQueries[index]
      if (!exam.result.published) {
        return { exam, status: "pending", ownRankings: [], primaryRanking: null }
      }
      if (q?.data && q.data.data.own_rankings.length > 0) {
        const own = q.data.data.own_rankings
        const primary =
          own.find((r) => r.ranking?.scope_type === "institute") ??
          own.find((r) => r.ranking?.scope_type === "branch") ??
          own[0] ??
          null
        return {
          exam,
          status: "published",
          ownRankings: own,
          primaryRanking: primary,
        }
      }
      if (q?.isLoading || q?.isFetching) {
        return { exam, status: "pending", ownRankings: [], primaryRanking: null }
      }
      return {
        exam,
        status: "unavailable",
        ownRankings: [],
        primaryRanking: null,
      }
    })
  }, [eligibleExams, rankingQueries])

  const courseOptions = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const exam of eligibleExams) {
      for (const c of exam.courses) map.set(c.id, c.name)
    }
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [eligibleExams])

  const searchLower = searchInput.trim().toLowerCase()

  const baseFiltered = React.useMemo(
    () =>
      items.filter((item) => {
        if (courseId && !item.exam.courses.some((c) => c.id === courseId)) {
          return false
        }
        if (scopeFilter !== "all") {
          if (item.status !== "published") return false
          if (
            !item.ownRankings.some(
              (r) => r.ranking?.scope_type === scopeFilter
            )
          ) {
            return false
          }
        }
        if (searchLower) {
          const hay = `${item.exam.name} ${item.exam.courses.map((c) => c.name).join(" ")} ${item.exam.subjects.map((s) => s.name).join(" ")}`.toLowerCase()
          if (!hay.includes(searchLower)) return false
        }
        return true
      }),
    [items, courseId, scopeFilter, searchLower]
  )

  const counts = React.useMemo(() => {
    let published = 0
    let pending = 0
    let unavailable = 0
    for (const i of baseFiltered) {
      if (i.status === "published") published += 1
      else if (i.status === "pending") pending += 1
      else unavailable += 1
    }
    return {
      all: baseFiltered.length,
      published,
      pending,
      unavailable,
    }
  }, [baseFiltered])

  const visibleItems = React.useMemo(() => {
    if (activeTab === "all") return baseFiltered
    return baseFiltered.filter((i) => i.status === activeTab)
  }, [baseFiltered, activeTab])

  // Summary stats derived strictly from published own rankings
  const performanceStats = React.useMemo(() => {
    const published = items.filter((i) => i.status === "published" && i.primaryRanking)
    const topRanks = published.filter((i) => (i.primaryRanking?.rank ?? 99) <= 3).length
    const avgPct = published.length
      ? Math.round(
          published.reduce(
            (sum, i) => sum + (i.primaryRanking?.percentage ?? 0),
            0
          ) / published.length
        )
      : null
    return {
      topRanks,
      totalRankings: published.length,
      avgPct,
    }
  }, [items])

  const recentAchievements = (achievementsQuery.data?.achievements ?? []).slice(0, 3)

  const tabs: ReadonlyArray<{ id: RankingsFilterTab; label: string }> = [
    { id: "all", label: "All Rankings" },
    { id: "published", label: "Published" },
    { id: "pending", label: "Pending" },
    { id: "unavailable", label: "Unavailable" },
  ]

  const isLoading = examsQuery.isLoading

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
        <span className="font-medium text-foreground">Rankings</span>
      </nav>

      {/* Heading */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2 lg:flex-col lg:gap-0.5">
          <Link
            href="/progress"
            aria-label="Back to Progress"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Rankings
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              View your published examination rankings and leaderboards.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Refresh rankings"
          disabled={examsQuery.isFetching}
          onClick={() => {
            void examsQuery.refetch()
            for (const q of rankingQueries) void q.refetch()
          }}
        >
          <RefreshCwIcon
            className={cn("size-4", examsQuery.isFetching && "animate-spin")}
            aria-hidden="true"
          />
        </Button>
      </div>

      {/* Main Split: List (8) + Summary Sidebar (4) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          {/* Pill Tabs */}
          <div
            role="tablist"
            aria-label="Filter rankings by status"
            className="flex flex-wrap items-center gap-2"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-xs dark:shadow-none"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle"
                  )}
                >
                  {tab.label}
                  {!isLoading ? ` (${counts[tab.id]})` : ""}
                </button>
              )
            })}
          </div>

          {/* Filter Bar */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              aria-label="Filter by course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="">All Courses</option>
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by ranking scope"
              value={scopeFilter}
              onChange={(e) =>
                setScopeFilter(e.target.value as "all" | RankingScopeType)
              }
              className="h-11 rounded-xl border border-input bg-card px-3 text-sm font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="all">All Scopes</option>
              <option value="institute">Institute Ranking</option>
              <option value="branch">Branch Ranking</option>
              <option value="batch">Batch Ranking</option>
            </select>

            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search examinations..."
                aria-label="Search examinations"
                className="pl-10"
              />
            </div>
          </div>

          {/* Rankings Cards */}
          {isLoading ? (
            <DashboardSectionSkeleton rows={4} />
          ) : examsQuery.isError ? (
            <DashboardSectionError
              title="Could not load rankings"
              message="Unable to fetch your completed examinations for rankings right now."
              retryable
              onRetry={() => void examsQuery.refetch()}
            />
          ) : visibleItems.length === 0 ? (
            <Card>
              <CardContent className="py-10">
                <DashboardSectionEmpty
                  icon={TrophyIcon}
                  tone="primary"
                  title="No examination rankings yet"
                  description="Published competitive and official examination rankings will appear here once finalized by your institute. Practice tests are excluded from rankings."
                />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => (
                <RankingListCard
                  key={item.exam.id}
                  item={item}
                  timeZone={timeZone}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Sidebar matching bottom-right UI reference */}
        <aside className="space-y-4 lg:col-span-4">
          <Card>
            <CardContent className="space-y-3.5 p-5">
              <h2 className="text-sm font-bold text-foreground">
                Your Ranking Performance
              </h2>
              <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                <MiniStat
                  icon={TrophyIcon}
                  iconClass="bg-warning-soft text-warning-soft-foreground"
                  value={String(performanceStats.topRanks)}
                  label="Top Ranks"
                />
                <MiniStat
                  icon={MedalIcon}
                  iconClass="bg-primary-soft text-primary"
                  value={String(performanceStats.totalRankings)}
                  label="Rankings"
                />
                <MiniStat
                  icon={TrendingUpIcon}
                  iconClass="bg-success-soft text-success-soft-foreground"
                  value={
                    performanceStats.avgPct !== null
                      ? `${performanceStats.avgPct}%`
                      : "—"
                  }
                  label="Avg Score"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-foreground">
                  Recent Achievements
                </h2>
                <Link
                  href="/progress/rewards?tab=achievements"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View All
                </Link>
              </div>
              {recentAchievements.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Your earned achievements will appear here.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {recentAchievements.map((ach) => {
                    const pubMeta = getAchievementPublicationMeta(
                      ach.publication_status
                    )
                    return (
                      <li key={ach.id}>
                        <Link
                          href={`/progress/achievements/${encodeURIComponent(ach.id)}`}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-surface-subtle p-2.5 transition-colors hover:border-primary/35"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning-soft-foreground">
                              <StarIcon className="size-4 fill-current" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-foreground">
                                {ach.title}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {ach.examination.title}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant={pubMeta.variant}
                            className="shrink-0 rounded-md px-2 py-0.5 text-[10px]"
                          >
                            {pubMeta.label}
                          </Badge>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function RankingListCard({
  item,
  timeZone,
}: {
  item: ExamRankingListItem
  timeZone: string
}) {
  const { exam, status, primaryRanking } = item
  const dateLabel = formatInstituteDate(exam.start_date, timeZone)
  const courseLine = [
    exam.courses.map((c) => c.name).join(", "),
    exam.subjects.map((s) => s.name).join(", "),
  ]
    .filter(Boolean)
    .join(" • ")

  const isTopRank = primaryRanking !== null && primaryRanking.rank <= 3
  const scopeLabel = primaryRanking?.ranking
    ? formatRankingScopeLabel(primaryRanking.ranking.scope_type)
    : null
  const href =
    status === "published"
      ? `/progress/rankings/${encodeURIComponent(exam.id)}`
      : `/exams/${encodeURIComponent(exam.id)}`

  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:border-primary/35 hover:shadow-xs sm:px-5 dark:shadow-none"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <div
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12",
            status === "published"
              ? isTopRank
                ? "bg-warning-soft text-warning-soft-foreground"
                : "bg-primary-soft text-primary"
              : "bg-surface-subtle text-muted-foreground"
          )}
          aria-hidden="true"
        >
          {status === "published" ? (
            <TrophyIcon className="size-5.5" />
          ) : (
            <AwardIcon className="size-5.5" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-[15px] font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            {exam.name}
          </p>
          {courseLine ? (
            <p className="truncate text-xs text-muted-foreground sm:text-[13px]">
              {courseLine}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground tabular-nums">
            {dateLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{dateLabel}</span>
              </span>
            ) : null}
            {scopeLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{scopeLabel}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="flex flex-col items-end gap-1">
          <Badge
            variant={
              status === "published"
                ? "success"
                : status === "pending"
                  ? "warning"
                  : "secondary"
            }
            className="rounded-md px-2.5 py-0.5 text-[11px]"
          >
            {status === "published"
              ? "Published"
              : status === "pending"
                ? "Pending"
                : "Unavailable"}
          </Badge>

          {status === "published" && primaryRanking ? (
            <>
              <p className="text-sm font-bold text-foreground tabular-nums">
                Rank {primaryRanking.rank}
                {primaryRanking.ranking
                  ? ` / ${primaryRanking.ranking.participant_count}`
                  : ""}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                Score: {formatMarksNumber(primaryRanking.obtained_marks)} /{" "}
                {formatMarksNumber(primaryRanking.maximum_marks)} (
                {formatPercentage(primaryRanking.percentage)})
              </p>
            </>
          ) : (
            <p className="hidden text-xs text-muted-foreground sm:block">
              {status === "pending"
                ? "Ranking will be published soon"
                : "Private or not finalized"}
            </p>
          )}
        </div>

        <ChevronRightIcon
          className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}

function MiniStat({
  icon: Icon,
  iconClass,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>
  iconClass: string
  value: string
  label: string
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-border bg-surface-subtle p-2.5">
      <span
        className={cn(
          "mb-1.5 flex size-8 items-center justify-center rounded-lg",
          iconClass
        )}
        aria-hidden="true"
      >
        <Icon className="size-4" />
      </span>
      <span className="text-base font-bold leading-none text-foreground">
        {value}
      </span>
      <span className="mt-1 text-[10px] font-medium text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
