"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  AwardIcon,
  CrownIcon,
  InfoIcon,
  LockIcon,
  TrophyIcon,
  UsersIcon,
} from "lucide-react"

import { StudentAvatar } from "@/components/common/student-avatar"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDateTime,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { isValidUuid } from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { useExamRankings } from "@/features/progress/hooks/use-progress-data"
import type {
  OwnRankingEntry,
  RankingScopeType,
} from "@/features/progress/types"
import {
  formatRankingScopeLabel,
  formatRewardValue,
  getRewardStatusMeta,
  mapProgressError,
} from "@/features/progress/utils"
import { cn } from "@/lib/utils"

const LEADERBOARD_PAGE_SIZE = 25

export function LeaderboardView({ examId }: { examId: string }) {
  const { activeInstituteId, isTransitioning, institute, student } =
    useActiveInstituteContext()
  const isValid = isValidUuid(examId)
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const studentFullName = student
    ? [student.first_name, student.last_name].filter(Boolean).join(" ").trim()
    : ""

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <LeaderboardContent
      key={`${activeInstituteId}:${examId}`}
      instituteId={activeInstituteId}
      examId={examId}
      isValid={isValid}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
      studentFullName={studentFullName}
    />
  )
}

function LeaderboardContent({
  instituteId,
  examId,
  isValid,
  isTransitioning,
  timeZone,
  studentFullName,
}: {
  instituteId: string
  examId: string
  isValid: boolean
  isTransitioning: boolean
  timeZone: string
  studentFullName: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning && isValid
  const [activeTab, setActiveTab] = React.useState<"leaderboard" | "mine">(
    "leaderboard"
  )
  const [selectedScope, setSelectedScope] = React.useState<{
    scope_type: RankingScopeType
    scope_id?: string
  } | null>(null)
  const [offset, setOffset] = React.useState(0)

  // Initial load without scope filter reveals every authorized scope for this student
  const baseQuery = useExamRankings(
    instituteId,
    examId,
    { limit: LEADERBOARD_PAGE_SIZE, offset },
    canQuery && !selectedScope
  )

  const scopedQuery = useExamRankings(
    instituteId,
    examId,
    selectedScope
      ? {
          scope_type: selectedScope.scope_type,
          ...(selectedScope.scope_type !== "institute" && selectedScope.scope_id
            ? { scope_id: selectedScope.scope_id }
            : {}),
          limit: LEADERBOARD_PAGE_SIZE,
          offset,
        }
      : undefined,
    canQuery && Boolean(selectedScope)
  )

  const activeQuery = selectedScope ? scopedQuery : baseQuery
  const payload = activeQuery.data?.data
  const ownRankings = React.useMemo(
    () => payload?.own_rankings ?? [],
    [payload?.own_rankings]
  )
  const allAuthorizedScopes = React.useMemo(
    () => baseQuery.data?.data.own_rankings ?? ownRankings,
    [baseQuery.data?.data.own_rankings, ownRankings]
  )

  const currentScopeKey = selectedScope
    ? `${selectedScope.scope_type}:${selectedScope.scope_id ?? "all"}`
    : ownRankings[0]?.ranking
      ? `${ownRankings[0].ranking.scope_type}:${ownRankings[0].ranking.batch_id ?? ownRankings[0].ranking.branch_id ?? "all"}`
      : null

  const leaderboardEntries = React.useMemo(() => {
    const raw = payload?.leaderboard ?? []
    if (!currentScopeKey) return raw
    const [type, id] = currentScopeKey.split(":")
    return raw.filter(
      (entry) =>
        entry.ranking.scope_type === type &&
        (type === "institute" || entry.ranking.scope_id === id)
    )
  }, [payload?.leaderboard, currentScopeKey])

  if (!isValid) {
    return (
      <div className="space-y-4">
        <BackToRankingsLink />
        <DashboardSectionError
          title="Invalid ranking link"
          message="The requested examination identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (baseQuery.isLoading && !payload) {
    return <DashboardSectionSkeleton rows={6} />
  }

  if (activeQuery.isError || !payload) {
    const mapped = mapProgressError(activeQuery.error)
    return (
      <div className="space-y-4">
        <BackToRankingsLink />
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void activeQuery.refetch()}
        />
      </div>
    )
  }

  const hasLeaderboard = Array.isArray(payload.leaderboard)
  const activeOwnEntry =
    ownRankings.find((entry) => {
      if (!entry.ranking || !currentScopeKey) return false
      const [type, id] = currentScopeKey.split(":")
      return (
        entry.ranking.scope_type === type &&
        (type === "institute" ||
          (entry.ranking.batch_id ?? entry.ranking.branch_id) === id)
      )
    }) ?? ownRankings[0]

  const totalParticipants =
    activeOwnEntry?.ranking?.participant_count ??
    leaderboardEntries[0]?.ranking.participant_count ??
    leaderboardEntries.length

  const hasPrev = offset > 0
  const hasNext = offset + LEADERBOARD_PAGE_SIZE < totalParticipants

  return (
    <div className="space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/progress/rankings" className="hover:text-foreground">
          Rankings
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate">{payload.exam.name}</span>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Leaderboard</span>
      </nav>

      {/* Header matching top-right reference */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Link
            href="/progress/rankings"
            aria-label="Back to Rankings"
            className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {payload.exam.name}
            </h1>
            {activeOwnEntry?.ranking ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                <span>
                  Finalized{" "}
                  {formatInstituteDateTime(
                    activeOwnEntry.ranking.finalized_at,
                    timeZone
                  ) ?? ""}
                </span>
                {activeOwnEntry.ranking.version > 1 ? (
                  <Badge variant="info" className="rounded-md px-2 py-0.5 text-[10px]">
                    Updated v{activeOwnEntry.ranking.version}
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Scope Selector Pill */}
        {allAuthorizedScopes.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {allAuthorizedScopes.map((entry) => {
              if (!entry.ranking) return null
              const scopeType = entry.ranking.scope_type
              const scopeId =
                entry.ranking.batch_id ?? entry.ranking.branch_id ?? undefined
              const key = `${scopeType}:${scopeId ?? "all"}`
              const selected = currentScopeKey === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setOffset(0)
                    setSelectedScope({ scope_type: scopeType, scope_id: scopeId })
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                    selected
                      ? "border-primary bg-primary-soft text-primary-soft-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-surface-subtle"
                  )}
                >
                  <UsersIcon className="size-3.5" aria-hidden="true" />
                  <span>{formatRankingScopeLabel(scopeType)}</span>
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      {/* Underline Tabs matching top-right reference */}
      <div
        role="tablist"
        aria-label="Ranking view"
        className="flex gap-6 border-b border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "leaderboard"}
          onClick={() => setActiveTab("leaderboard")}
          className={cn(
            "relative pb-3 text-sm font-semibold transition-colors",
            activeTab === "leaderboard"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Leaderboard
          {activeTab === "leaderboard" ? (
            <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
          ) : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "mine"}
          onClick={() => setActiveTab("mine")}
          className={cn(
            "relative pb-3 text-sm font-semibold transition-colors",
            activeTab === "mine"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          My Performance
          {activeTab === "mine" ? (
            <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
          ) : null}
        </button>
      </div>

      {activeTab === "mine" ? (
        <MyPerformanceTab
          examId={examId}
          ownRankings={allAuthorizedScopes}
          timeZone={timeZone}
        />
      ) : !hasLeaderboard ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <LockIcon className="size-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              Full leaderboard is private
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Your institute has enabled personal rank visibility only for this
              examination. Check the <strong>My Performance</strong> tab to view
              your rank and rewards.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveTab("mine")}
            >
              View My Performance
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-subtle text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="w-16 px-4 py-3 text-center">#</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="hidden px-4 py-3 text-right sm:table-cell">
                      Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {leaderboardEntries.map((entry, idx) => {
                    const isMe =
                      Boolean(activeOwnEntry) &&
                      entry.rank === activeOwnEntry?.rank &&
                      entry.obtained_marks === activeOwnEntry?.obtained_marks &&
                      studentFullName !== "" &&
                      entry.student_name.toLowerCase() ===
                        studentFullName.toLowerCase()
                    const isTopThree = entry.rank <= 3
                    return (
                      <tr
                        key={`${entry.rank}-${entry.student_name}-${idx}`}
                        className={cn(
                          "transition-colors",
                          isMe
                            ? "bg-primary-soft/65 font-semibold"
                            : "hover:bg-surface-subtle/70"
                        )}
                      >
                        <td className="px-4 py-3.5 text-center tabular-nums">
                          {entry.rank === 1 ? (
                            <CrownIcon
                              className="mx-auto size-5 fill-warning text-warning"
                              aria-label="Rank 1"
                            />
                          ) : entry.rank === 2 ? (
                            <CrownIcon
                              className="mx-auto size-5 fill-muted-foreground/60 text-muted-foreground"
                              aria-label="Rank 2"
                            />
                          ) : entry.rank === 3 ? (
                            <CrownIcon
                              className="mx-auto size-5 fill-warning/60 text-warning-soft-foreground"
                              aria-label="Rank 3"
                            />
                          ) : (
                            <span className="font-bold text-foreground">
                              {entry.rank}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <StudentAvatar
                              name={entry.student_name}
                              photoUrl={null}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  "truncate text-sm",
                                  isMe
                                    ? "font-bold text-primary-soft-foreground"
                                    : "font-semibold text-foreground"
                                )}
                              >
                                {entry.student_name}
                                {isMe ? " (You)" : ""}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Rank {entry.rank}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums">
                          <p className="font-bold text-foreground">
                            {formatMarksNumber(entry.obtained_marks)} /{" "}
                            {formatMarksNumber(entry.maximum_marks)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatPercentage(entry.percentage)}
                          </p>
                        </td>
                        <td className="hidden px-4 py-3.5 text-right sm:table-cell">
                          {entry.rank === 1 ? (
                            <Badge
                              variant="warning"
                              className="rounded-md px-2.5 py-0.5 text-[11px]"
                            >
                              <TrophyIcon className="mr-1 size-3" aria-hidden="true" />
                              Top Performer
                            </Badge>
                          ) : isTopThree ? (
                            <Badge
                              variant="info"
                              className="rounded-md px-2.5 py-0.5 text-[11px]"
                            >
                              Top 3
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {hasPrev || hasNext ? (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground tabular-nums">
                <span>
                  Showing {offset + 1}–
                  {Math.min(offset + leaderboardEntries.length, totalParticipants)}{" "}
                  of {totalParticipants}
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!hasPrev}
                    onClick={() =>
                      setOffset((prev) => Math.max(0, prev - LEADERBOARD_PAGE_SIZE))
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!hasNext}
                    onClick={() =>
                      setOffset((prev) => prev + LEADERBOARD_PAGE_SIZE)
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <InfoIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span>
          Shared ranks are preserved for tied scores. Only backend-authorized
          student display fields are shown.
        </span>
      </p>
    </div>
  )
}

function MyPerformanceTab({
  examId,
  ownRankings,
  timeZone,
}: {
  examId: string
  ownRankings: OwnRankingEntry[]
  timeZone: string
}) {
  if (ownRankings.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No personal ranking record was found for this examination.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {ownRankings.map((entry, idx) => (
          <Card key={entry.ranking?.id ?? idx}>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <Badge variant="default" className="rounded-md px-2.5 py-0.5 text-xs">
                  {entry.ranking
                    ? formatRankingScopeLabel(entry.ranking.scope_type)
                    : "Ranking"}
                </Badge>
                {entry.ranking && entry.ranking.version > 1 ? (
                  <Badge variant="info" className="rounded-md px-2 py-0.5 text-[10px]">
                    Updated v{entry.ranking.version}
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <div>
                  <p className="text-3xl font-bold text-foreground">
                    #{entry.rank}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    out of {entry.ranking?.participant_count ?? "—"} participants
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-foreground">
                    {formatMarksNumber(entry.obtained_marks)} /{" "}
                    {formatMarksNumber(entry.maximum_marks)}
                  </p>
                  <p className="text-xs font-semibold text-success-soft-foreground">
                    {formatPercentage(entry.percentage)}
                  </p>
                </div>
              </div>

              {entry.ranking?.finalized_at ? (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Finalized{" "}
                  {formatInstituteDateTime(entry.ranking.finalized_at, timeZone)}
                </p>
              ) : null}

              {entry.rewards.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase">
                    Rewards Earned
                  </p>
                  {entry.rewards.map((award, rIdx) => {
                    const statusMeta = getRewardStatusMeta(award.status)
                    const val = formatRewardValue(
                      award.reward.value_amount,
                      award.reward.currency
                    )
                    return (
                      <div
                        key={rIdx}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-foreground">
                            {award.reward.name}
                          </p>
                          {val ? (
                            <p className="text-muted-foreground tabular-nums">
                              {val}
                            </p>
                          ) : null}
                        </div>
                        <Badge
                          variant={statusMeta.variant}
                          className="rounded-md px-2 py-0.5 text-[10px]"
                        >
                          {statusMeta.label}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      <Link
        href={`/exams/results/${encodeURIComponent(examId)}`}
        className={cn(buttonVariants({ variant: "outline" }), "inline-flex")}
      >
        <AwardIcon className="size-4" aria-hidden="true" />
        <span>View Examination Result Details</span>
      </Link>
    </div>
  )
}

function BackToRankingsLink() {
  return (
    <Link
      href="/progress/rankings"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Rankings</span>
    </Link>
  )
}
