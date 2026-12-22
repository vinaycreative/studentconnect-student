"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  AwardIcon,
  CalendarIcon,
  ChevronRightIcon,
  ClockIcon,
  LandmarkIcon,
  MonitorIcon,
  RefreshCwIcon,
  SearchIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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
import { useOfficialExamResults } from "@/features/results/hooks/use-exam-results"
import type {
  OfficialExamResult,
  ResultsTabId,
  ResultTypeFilter,
} from "@/features/results/types"
import {
  getPublicationStatusMeta,
  getResultOutcomeMeta,
  mapResultsError,
} from "@/features/results/utils"
import { cn } from "@/lib/utils"

type CombinedListItem =
  | { kind: "result"; key: string; sortDate: string; result: OfficialExamResult }
  | { kind: "pending"; key: string; sortDate: string; exam: StudentExam }

export function ResultsListView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <ResultsListContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function ResultsListContent({
  instituteId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning
  const [activeTab, setActiveTab] = React.useState<ResultsTabId>("all")
  const [courseId, setCourseId] = React.useState("")
  const [typeFilter, setTypeFilter] = React.useState<ResultTypeFilter>("all")
  const [fromDate, setFromDate] = React.useState("")
  const [toDate, setToDate] = React.useState("")
  const [searchInput, setSearchInput] = React.useState("")

  // Fetch catalog unfiltered to populate Course options reliably
  const catalogQuery = useOfficialExamResults(
    instituteId,
    { limit: 100, offset: 0 },
    canQuery
  )
  const hasServerFilters = Boolean(courseId || fromDate || toDate)
  const filteredResultsQuery = useOfficialExamResults(
    instituteId,
    {
      limit: 100,
      offset: 0,
      ...(courseId ? { course_id: courseId } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
    },
    canQuery && hasServerFilters
  )
  const resultsQuery = hasServerFilters ? filteredResultsQuery : catalogQuery

  // Concluded exams without published results appear strictly as Pending (never 0 marks!)
  const concludedExamsQuery = useStudentExams(
    instituteId,
    { status: "completed", limit: 100, offset: 0 },
    canQuery
  )

  const publishedResults = React.useMemo(
    () => resultsQuery.data?.results ?? [],
    [resultsQuery.data?.results]
  )

  const pendingExams = React.useMemo(() => {
    const visibleExamIds = new Set(publishedResults.map((r) => r.exam_id))
    return (concludedExamsQuery.data?.exams ?? []).filter((exam) => {
      if (exam.result.published) return false
      if (visibleExamIds.has(exam.id)) return false
      if (courseId && !exam.courses.some((c) => c.id === courseId)) return false
      if (fromDate && exam.start_date < fromDate) return false
      if (toDate && exam.start_date > toDate) return false
      return true
    })
  }, [concludedExamsQuery.data?.exams, publishedResults, courseId, fromDate, toDate])

  const courseOptions = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const r of catalogQuery.data?.results ?? []) {
      if (r.course) map.set(r.course.id, r.course.name)
    }
    for (const e of concludedExamsQuery.data?.exams ?? []) {
      for (const c of e.courses) map.set(c.id, c.name)
    }
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [catalogQuery.data?.results, concludedExamsQuery.data?.exams])

  const searchLower = searchInput.trim().toLowerCase()

  const filteredPublished = React.useMemo(
    () =>
      publishedResults.filter((item) => {
        if (typeFilter !== "all" && item.examination_type !== typeFilter) {
          return false
        }
        if (searchLower) {
          const hay = `${item.title} ${item.course?.name ?? ""} ${item.batch?.name ?? ""}`.toLowerCase()
          if (!hay.includes(searchLower)) return false
        }
        return true
      }),
    [publishedResults, typeFilter, searchLower]
  )

  const filteredPending = React.useMemo(
    () =>
      pendingExams.filter((exam) => {
        if (typeFilter !== "all" && exam.examination_type !== typeFilter) {
          return false
        }
        if (searchLower) {
          const courseNames = exam.courses.map((c) => c.name).join(" ")
          const subjectNames = exam.subjects.map((s) => s.name).join(" ")
          if (!`${exam.name} ${courseNames} ${subjectNames}`.toLowerCase().includes(searchLower)) {
            return false
          }
        }
        return true
      }),
    [pendingExams, typeFilter, searchLower]
  )

  const combinedItems: CombinedListItem[] = React.useMemo(() => {
    const items: CombinedListItem[] = []
    if (activeTab !== "pending") {
      for (const result of filteredPublished) {
        items.push({
          kind: "result",
          key: `result:${result.id}`,
          sortDate: result.examination_date,
          result,
        })
      }
    }
    if (activeTab !== "published") {
      for (const exam of filteredPending) {
        items.push({
          kind: "pending",
          key: `pending:${exam.id}`,
          sortDate: exam.start_date,
          exam,
        })
      }
    }
    items.sort((a, b) => b.sortDate.localeCompare(a.sortDate))
    return items
  }, [activeTab, filteredPublished, filteredPending])

  const counts = {
    all: filteredPublished.length + filteredPending.length,
    published: filteredPublished.length,
    pending: filteredPending.length,
  }

  const tabs: ReadonlyArray<{ id: ResultsTabId; label: string }> = [
    { id: "all", label: "All Results" },
    { id: "published", label: "Published" },
    { id: "pending", label: "Pending" },
  ]

  const isLoading = resultsQuery.isLoading
  const errorMeta = resultsQuery.isError
    ? mapResultsError(resultsQuery.error)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Breadcrumb matching top-left reference */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams" className="hover:text-foreground">
          Examinations
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Results</span>
      </nav>

      {/* Heading Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2 lg:flex-col lg:gap-0.5">
          <Link
            href="/exams"
            aria-label="Back to Examinations"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Examination Results
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              View your official examination results and performance.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Refresh results"
          disabled={resultsQuery.isFetching}
          onClick={() => {
            void resultsQuery.refetch()
            void concludedExamsQuery.refetch()
          }}
        >
          <RefreshCwIcon
            className={cn("size-4", resultsQuery.isFetching && "animate-spin")}
            aria-hidden="true"
          />
        </Button>
      </div>

      {/* Pill Tabs matching UI reference */}
      <div
        role="tablist"
        aria-label="Filter results by status"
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
                "inline-flex min-h-9 shrink-0 items-center rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px]",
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
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        {courseOptions.length > 0 ? (
          <select
            aria-label="Filter by course"
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
            className="h-11 rounded-xl border border-input bg-card px-3.5 text-sm font-medium text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 lg:col-span-3"
          >
            <option value="">All Courses</option>
            {courseOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        ) : null}

        <select
          aria-label="Filter by examination type"
          value={typeFilter}
          onChange={(event) =>
            setTypeFilter(event.target.value as ResultTypeFilter)
          }
          className="h-11 rounded-xl border border-input bg-card px-3.5 text-sm font-medium text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 lg:col-span-3"
        >
          <option value="all">All Types</option>
          <option value="online_competitive">Online Exams</option>
          <option value="offline">Offline Exams</option>
        </select>

        <div
          className={cn(
            "relative",
            courseOptions.length > 0 ? "lg:col-span-6" : "lg:col-span-9"
          )}
        >
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search results..."
            aria-label="Search results"
            className="pl-10"
          />
        </div>
      </div>

      {/* Results List */}
      {isLoading ? (
        <DashboardSectionSkeleton rows={4} />
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void resultsQuery.refetch()}
        />
      ) : combinedItems.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <DashboardSectionEmpty
              icon={AwardIcon}
              tone="primary"
              title="No examination results found"
              description="Official offline and competitive examination results will appear here once released by your institute. Practice test scores live under Practice Tests."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {combinedItems.map((item) =>
            item.kind === "result" ? (
              <PublishedResultRow
                key={item.key}
                result={item.result}
                timeZone={timeZone}
              />
            ) : (
              <PendingExamRow
                key={item.key}
                exam={item.exam}
                timeZone={timeZone}
              />
            )
          )}
        </div>
      )}

      {/* Optional compact date range filter strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-muted-foreground">
        <p>
          Practice test scores are kept separate under{" "}
          <Link
            href="/exams/practice"
            className="font-semibold text-primary hover:underline"
          >
            Practice Tests
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5">
            <span>From</span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-8 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
            />
          </label>
          <label className="inline-flex items-center gap-1.5">
            <span>To</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              className="h-8 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
            />
          </label>
          {fromDate || toDate || courseId || typeFilter !== "all" || searchInput ? (
            <button
              type="button"
              onClick={() => {
                setFromDate("")
                setToDate("")
                setCourseId("")
                setTypeFilter("all")
                setSearchInput("")
                setActiveTab("all")
              }}
              className="font-semibold text-primary hover:underline"
            >
              Reset
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function PublishedResultRow({
  result,
  timeZone,
}: {
  result: OfficialExamResult
  timeZone: string
}) {
  const isOnline = result.examination_type === "online_competitive"
  const Icon = isOnline ? MonitorIcon : LandmarkIcon
  const outcomeMeta = getResultOutcomeMeta(result.result_status)
  const pubMeta = getPublicationStatusMeta(result.publication_status)
  const dateLabel = formatInstituteDate(result.examination_date, timeZone)
  const hasMarks =
    result.obtained_marks !== null && result.maximum_marks !== null

  const subtitleParts = [result.course?.name, result.batch?.name].filter(Boolean)
  const href = `/exams/results/${encodeURIComponent(result.exam_id)}${
    result.attempt_id
      ? `?attemptId=${encodeURIComponent(result.attempt_id)}`
      : ""
  }`

  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all duration-150 outline-none hover:border-primary/35 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring/40 sm:gap-4 sm:px-5 dark:shadow-none"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <div
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12",
            isOnline
              ? "bg-primary-soft text-primary"
              : "bg-surface-subtle text-foreground/75"
          )}
          aria-hidden="true"
        >
          <Icon className="size-5.5" strokeWidth={1.9} />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-[15px] font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            {result.title}
          </p>
          {subtitleParts.length > 0 ? (
            <p className="truncate text-xs text-muted-foreground sm:text-[13px]">
              {subtitleParts.join(" • ")}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground tabular-nums">
            {dateLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{dateLabel}</span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              {isOnline ? (
                <MonitorIcon className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <LandmarkIcon className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{isOnline ? "Online Exam" : "Offline Exam"}</span>
            </span>
          </div>

          {/* Mobile summary */}
          <div className="flex flex-wrap items-center gap-2 pt-1 sm:hidden">
            <Badge
              variant={result.result_status ? outcomeMeta.variant : pubMeta.variant}
              className="rounded-md px-2 py-0.5 text-[11px]"
            >
              {result.result_status ? outcomeMeta.label : pubMeta.label}
            </Badge>
            {hasMarks ? (
              <span className="text-xs font-bold text-foreground tabular-nums">
                {formatMarksNumber(result.obtained_marks)} /{" "}
                {formatMarksNumber(result.maximum_marks)}
                {result.percentage !== null
                  ? ` (${formatPercentage(result.percentage)})`
                  : ""}
              </span>
            ) : null}
            {result.grade ? (
              <span className="text-xs font-medium text-muted-foreground">
                • Grade {result.grade}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Desktop Right Summary matching UI reference */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden flex-col items-end gap-1 sm:flex">
          <Badge
            variant={result.result_status ? outcomeMeta.variant : pubMeta.variant}
            className="rounded-md px-2.5 py-0.5 text-[11px]"
          >
            {result.result_status ? outcomeMeta.label : pubMeta.label}
          </Badge>
          {hasMarks ? (
            <p className="text-sm font-bold text-foreground tabular-nums">
              {formatMarksNumber(result.obtained_marks)} /{" "}
              {formatMarksNumber(result.maximum_marks)}
            </p>
          ) : null}
          <p className="text-xs text-muted-foreground tabular-nums">
            {result.percentage !== null
              ? formatPercentage(result.percentage)
              : pubMeta.label}
            {result.grade ? ` | Grade ${result.grade}` : ""}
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

function PendingExamRow({
  exam,
  timeZone,
}: {
  exam: StudentExam
  timeZone: string
}) {
  const isOnline = exam.examination_type === "online_competitive"
  const Icon = isOnline ? MonitorIcon : LandmarkIcon
  const dateLabel = formatInstituteDate(exam.start_date, timeZone)
  const courseLine = exam.courses.map((c) => c.name).join(" • ")

  return (
    <Link
      href={`/exams/${encodeURIComponent(exam.id)}`}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all duration-150 outline-none hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-ring/40 sm:gap-4 sm:px-5 dark:shadow-none"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground sm:size-12"
          aria-hidden="true"
        >
          <Icon className="size-5.5" strokeWidth={1.9} />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-[15px] font-bold text-foreground sm:text-base">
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
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Awaiting publication</span>
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="flex flex-col items-end gap-1">
          <Badge variant="warning" className="rounded-md px-2.5 py-0.5 text-[11px]">
            Pending
          </Badge>
          <p className="hidden text-xs text-muted-foreground sm:block">
            Marks unavailable
          </p>
        </div>
        <ChevronRightIcon
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}
