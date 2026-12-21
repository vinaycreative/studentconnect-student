"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  AwardIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ClockIcon,
  Code2Icon,
  DatabaseIcon,
  LayersIcon,
  ListChecksIcon,
  MonitorIcon,
  RefreshCwIcon,
  SearchIcon,
  TargetIcon,
  TrendingUpIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDateTime,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  usePracticeProgress,
  usePracticeTests,
} from "@/features/practice/hooks/use-practice-data"
import type {
  PracticeProgress,
  PracticeTabId,
  PracticeTest,
} from "@/features/practice/types"
import {
  PRACTICE_TABS,
  computePracticeTabCounts,
  formatPracticeDuration,
  formatScoreRatio,
  getPracticeStatusMeta,
  mapPracticeError,
} from "@/features/practice/utils"
import { cn } from "@/lib/utils"

const ICON_CYCLE = [LayersIcon, MonitorIcon, DatabaseIcon, Code2Icon] as const
const TONE_CYCLE = [
  "bg-primary-soft text-primary",
  "bg-info-soft text-info-soft-foreground",
  "bg-purple-soft text-purple-soft-foreground",
  "bg-teal-soft text-teal-soft-foreground",
] as const

export function PracticeLibraryView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <PracticeLibraryContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function PracticeLibraryContent({
  instituteId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [activeTab, setActiveTab] = React.useState<PracticeTabId>("all")
  const [subjectId, setSubjectId] = React.useState<string>("")
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [showProgress, setShowProgress] = React.useState(false)

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Fetch unfiltered catalog (cached separately) so subject filter options remain stable
  const catalogQuery = usePracticeTests(
    instituteId,
    { limit: 100, offset: 0 },
    canQuery
  )

  // Fetch filtered practice tests matching active subject / search
  const hasServerFilters = Boolean(subjectId || debouncedSearch)
  const filteredQuery = usePracticeTests(
    instituteId,
    {
      limit: 100,
      offset: 0,
      ...(subjectId ? { subject_id: subjectId } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    },
    canQuery && hasServerFilters
  )
  const testsQuery = hasServerFilters ? filteredQuery : catalogQuery
  const progressQuery = usePracticeProgress(instituteId, canQuery)

  const allTests = React.useMemo(
    () => testsQuery.data?.practiceTests ?? [],
    [testsQuery.data?.practiceTests]
  )
  const totalMatches = testsQuery.data?.pagination.total ?? allTests.length
  const counts = React.useMemo(
    () => computePracticeTabCounts(allTests),
    [allTests]
  )

  const knownSubjects = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const test of catalogQuery.data?.practiceTests ?? []) {
      for (const subject of test.subjects) {
        map.set(subject.id, subject.title)
      }
    }
    return [...map.entries()]
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title))
  }, [catalogQuery.data?.practiceTests])

  const visibleTests = React.useMemo(() => {
    if (activeTab === "all") {
      return allTests
    }
    return allTests.filter((test) => test.status === activeTab)
  }, [allTests, activeTab])

  const errorMeta = testsQuery.isError
    ? mapPracticeError(testsQuery.error)
    : null
  const progress = progressQuery.data

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop Breadcrumb matching reference screenshot */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams" className="hover:text-foreground">
          Examinations
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Practice Tests</span>
      </nav>

      {/* Heading Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2 lg:flex-col lg:gap-0.5">
          <Link
            href="/exams"
            aria-label="Back to Examinations"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Practice Tests
              </h1>
              <Badge variant="info" className="rounded-md px-2 py-0.5 text-[11px]">
                Practice Only
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Improve your skills with practice tests and track your progress.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={showProgress ? "default" : "outline"}
            size="sm"
            onClick={() => setShowProgress((prev) => !prev)}
            className="h-9"
          >
            <TrendingUpIcon className="size-4" aria-hidden="true" />
            <span>{showProgress ? "Hide Progress" : "Practice Progress"}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Refresh practice tests"
            disabled={testsQuery.isFetching}
            onClick={() => {
              void testsQuery.refetch()
              void progressQuery.refetch()
            }}
          >
            <RefreshCwIcon
              className={cn("size-4", testsQuery.isFetching && "animate-spin")}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      {/* Expandable Practice Progress Overview (strictly separate from official grades) */}
      {showProgress ? (
        <PracticeProgressPanel
          progress={progress}
          isLoading={progressQuery.isLoading}
          isError={progressQuery.isError}
          onRetry={() => void progressQuery.refetch()}
          timeZone={timeZone}
        />
      ) : null}

      {/* Pill Tabs matching reference screenshot */}
      <div
        role="tablist"
        aria-label="Filter practice tests by status"
        className="flex flex-wrap items-center gap-2"
      >
        {PRACTICE_TABS.map((tab) => {
          const active = activeTab === tab.id
          const showCount = !testsQuery.isLoading && totalMatches <= 100
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex min-h-9 shrink-0 items-center rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px]",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-xs dark:shadow-none"
                  : "border-border bg-card text-foreground hover:bg-surface-subtle"
              )}
            >
              {tab.label}
              {showCount ? ` (${counts[tab.id]})` : ""}
            </button>
          )
        })}
      </div>

      {/* Filter Bar (backend-supported Subject + Search) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        {knownSubjects.length > 0 ? (
          <select
            aria-label="Filter by subject"
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
            className="h-11 rounded-xl border border-input bg-card px-3.5 text-sm font-medium text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-52"
          >
            <option value="">All Subjects</option>
            {knownSubjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.title}
              </option>
            ))}
          </select>
        ) : null}

        <div className="relative flex-1">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search practice tests..."
            aria-label="Search practice tests"
            className="pl-10"
          />
        </div>

        {subjectId || debouncedSearch ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSubjectId("")
              setSearchInput("")
              setDebouncedSearch("")
              setActiveTab("all")
            }}
            className="h-11 shrink-0 text-muted-foreground"
          >
            Clear
          </Button>
        ) : null}
      </div>

      {/* Main Practice Test Cards List */}
      {testsQuery.isLoading ? (
        <div className="space-y-3">
          <DashboardSectionSkeleton rows={4} />
        </div>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void testsQuery.refetch()}
          isRetrying={testsQuery.isFetching}
        />
      ) : visibleTests.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <DashboardSectionEmpty
              icon={TargetIcon}
              tone="purple"
              title={
                allTests.length === 0
                  ? "No active practice tests"
                  : "No matching practice tests"
              }
              description={
                allTests.length === 0
                  ? "Practice tests assigned to your active enrollments will appear here. Formal examinations remain under My Examinations."
                  : "Try selecting a different status tab or clearing your search filters."
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleTests.map((test, index) => (
            <PracticeTestCard
              key={test.id}
              test={test}
              index={index}
              timeZone={timeZone}
            />
          ))}
        </div>
      )}

      {/* Subtle footer note preserving formal vs. practice distinction */}
      <p className="text-center text-xs text-muted-foreground sm:text-left">
        Practice tests are for self-paced learning and are kept separate from
        official examination results, formal grades, and rankings.
      </p>
    </div>
  )
}

function PracticeTestCard({
  test,
  index,
  timeZone,
}: {
  test: PracticeTest
  index: number
  timeZone: string
}) {
  const Icon = ICON_CYCLE[index % ICON_CYCLE.length]!
  const toneClass = TONE_CYCLE[index % TONE_CYCLE.length]!
  const statusMeta = getPracticeStatusMeta(test.status)
  const subjectLine = test.subjects.map((subject) => subject.title).join(" • ")
  const durationLabel = formatPracticeDuration(test.duration_minutes)
  const detailHref = `/exams/practice/${encodeURIComponent(test.id)}`
  const endsAtLabel = formatInstituteDateTime(test.availability_ends_at, timeZone)

  return (
    <Link
      href={detailHref}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all duration-150 outline-none hover:border-primary/35 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring/40 sm:gap-4 sm:px-5 sm:py-4 dark:shadow-none"
    >
      {/* Left: Icon tile + Info */}
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <div
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12",
            toneClass
          )}
          aria-hidden="true"
        >
          <Icon className="size-5.5" strokeWidth={1.9} />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-[15px] font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            {test.name}
          </p>
          <p className="truncate text-xs text-muted-foreground sm:text-[13px]">
            {subjectLine || test.description || "Practice Test"}
          </p>

          {/* Meta row matching UI reference */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <ListChecksIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{test.total_questions} Questions</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{durationLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BarChart3Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{formatMarksNumber(test.maximum_marks)} Marks</span>
            </span>
            {endsAtLabel ? (
              <span className="hidden text-[11px] xl:inline">
                Open until {endsAtLabel}
              </span>
            ) : null}
          </div>

          {/* Mobile status & score line */}
          <div className="flex flex-wrap items-center gap-2 pt-1 sm:hidden">
            <Badge
              variant={statusMeta.variant}
              className="rounded-md px-2 py-0.5 text-[11px]"
            >
              {statusMeta.label}
            </Badge>
            {test.personal_best_percentage !== null ? (
              <span className="text-xs font-semibold text-foreground tabular-nums">
                Best: {formatPercentage(test.personal_best_percentage)}
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground tabular-nums">
              Attempts: {test.attempt_count}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Status Badge + Best Score + Attempts + Chevron */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden flex-col items-end gap-1 sm:flex">
          <Badge
            variant={statusMeta.variant}
            className="rounded-md px-2.5 py-0.5 text-[11px]"
          >
            {statusMeta.label}
          </Badge>
          {test.personal_best_percentage !== null ? (
            <p className="text-xs font-bold text-foreground tabular-nums">
              Best: {formatPercentage(test.personal_best_percentage)}
            </p>
          ) : test.latest_attempt_percentage !== null ? (
            <p className="text-xs font-semibold text-foreground tabular-nums">
              Latest: {formatPercentage(test.latest_attempt_percentage)}
            </p>
          ) : null}
          <p className="text-[11px] text-muted-foreground tabular-nums">
            Attempts: {test.attempt_count}
            {test.attempt_limit !== null ? ` / ${test.attempt_limit}` : ""}
          </p>
        </div>

        <ChevronRightIcon
          className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}

function PracticeProgressPanel({
  progress,
  isLoading,
  isError,
  onRetry,
  timeZone,
}: {
  progress: PracticeProgress | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  timeZone: string
}) {
  return (
    <Card className="border-primary/20 bg-card">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <AwardIcon className="size-4.5 text-primary" aria-hidden="true" />
            <span>Practice Progress</span>
          </CardTitle>
          <Badge variant="info" className="rounded-md px-2 py-0.5 text-[11px]">
            Practice Only
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : isError || !progress ? (
          <DashboardSectionError
            title="Could not load practice progress"
            message="Your practice progress summary is temporarily unavailable."
            retryable
            onRetry={onRetry}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <ProgressStat
                label="Completed Tests"
                value={String(progress.practice_test_count)}
              />
              <ProgressStat
                label="Completed Attempts"
                value={String(progress.completed_attempt_count)}
              />
              <ProgressStat
                label="Average Score"
                value={
                  progress.completed_attempt_count > 0
                    ? formatPercentage(progress.average_percentage)
                    : "—"
                }
              />
              <ProgressStat
                label="Accuracy"
                value={
                  progress.completed_attempt_count > 0
                    ? formatPercentage(progress.accuracy_percentage)
                    : "—"
                }
              />
            </div>

            {progress.completed_attempt_count > 0 &&
            (progress.correct !== null ||
              progress.incorrect !== null ||
              progress.unanswered !== null) ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-border bg-surface-subtle px-4 py-2.5 text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-semibold text-success-soft-foreground">
                  <CheckCircle2Icon className="size-3.5" aria-hidden="true" />
                  Correct: {progress.correct ?? 0}
                </span>
                <span className="font-semibold text-error-soft-foreground">
                  Incorrect: {progress.incorrect ?? 0}
                </span>
                <span className="font-medium text-muted-foreground">
                  Unanswered: {progress.unanswered ?? 0}
                </span>
              </div>
            ) : null}

            {progress.recent_attempts.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Recent Practice Attempts
                </p>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {progress.recent_attempts.slice(0, 5).map((item, idx) => {
                    const scoreText = formatScoreRatio(
                      item.obtained_marks,
                      item.maximum_marks
                    )
                    const dateLabel = formatInstituteDateTime(
                      item.submitted_at ?? item.created_at,
                      timeZone
                    )
                    return (
                      <Link
                        key={`${item.exam_id}-${idx}`}
                        href={`/exams/practice/${encodeURIComponent(item.exam_id)}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm transition-colors hover:bg-surface-subtle"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {item.academic_exams.name}
                          </p>
                          {dateLabel ? (
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {dateLabel}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-2 tabular-nums">
                          {scoreText ? (
                            <span className="text-xs font-bold text-foreground">
                              {scoreText}
                            </span>
                          ) : null}
                          {item.percentage !== null ? (
                            <Badge
                              variant="success"
                              className="rounded-md px-2 py-0.5 text-[11px]"
                            >
                              {formatPercentage(item.percentage)}
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="rounded-md px-2 py-0.5 text-[11px]"
                            >
                              {item.status === "in_progress"
                                ? "In Progress"
                                : "Recorded"}
                            </Badge>
                          )}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function ProgressStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
        {value}
      </p>
    </div>
  )
}
