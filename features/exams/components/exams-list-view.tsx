"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  FilterIcon,
  RotateCwIcon,
  SearchIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { ExamCard } from "@/features/exams/components/exam-card"
import { ExamFiltersBar } from "@/features/exams/components/exam-filters-bar"
import { useStudentExams } from "@/features/exams/hooks/use-exams-data"
import type {
  ExaminationType,
  ExamFilterOption,
  ExamTabId,
} from "@/features/exams/types"
import {
  computeExamTabCounts,
  EXAM_PAGE_SIZE,
  examMatchesTab,
  mapExamError,
  resolveSafeTimeZone,
} from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useStudentCourseDetail,
  useStudentCourses,
} from "@/features/learn/hooks/use-learn-data"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const VALID_TABS = new Set<ExamTabId>([
  "all",
  "upcoming",
  "available",
  "completed",
  "closed",
])

const VALID_TYPES = new Set<ExaminationType>(["offline", "online_competitive"])

export function ExamsListView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const searchParams = useSearchParams()

  if (!activeInstituteId) {
    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            My Examinations
          </h1>
          <p className="text-sm text-muted-foreground">
            View your upcoming, available and completed examinations
          </p>
        </div>
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <ExamsListContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={resolveSafeTimeZone(institute?.timezone)}
      initialCourseParam={searchParams.get("course") ?? ""}
      initialSubjectParam={searchParams.get("subject") ?? ""}
      initialTypeParam={searchParams.get("type") ?? ""}
      initialStatusParam={searchParams.get("status") ?? ""}
      initialSearchParam={searchParams.get("search") ?? ""}
    />
  )
}

function ExamsListContent({
  instituteId,
  isTransitioning,
  timeZone,
  initialCourseParam,
  initialSubjectParam,
  initialTypeParam,
  initialStatusParam,
  initialSearchParam,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
  initialCourseParam: string
  initialSubjectParam: string
  initialTypeParam: string
  initialStatusParam: string
  initialSearchParam: string
}) {
  const safeInitialCourse = UUID_PATTERN.test(initialCourseParam)
    ? initialCourseParam
    : ""
  const safeInitialSubject = UUID_PATTERN.test(initialSubjectParam)
    ? initialSubjectParam
    : ""
  const safeInitialType = VALID_TYPES.has(initialTypeParam as ExaminationType)
    ? (initialTypeParam as ExaminationType)
    : ""
  const safeInitialTab: ExamTabId = VALID_TABS.has(
    initialStatusParam as ExamTabId
  )
    ? (initialStatusParam as ExamTabId)
    : "all"

  const [activeTab, setActiveTab] = React.useState<ExamTabId>(safeInitialTab)
  const [courseId, setCourseId] = React.useState(safeInitialCourse)
  const [subjectId, setSubjectId] = React.useState(safeInitialSubject)
  const [typeFilter, setTypeFilter] = React.useState<ExaminationType | "">(
    safeInitialType
  )
  const [searchInput, setSearchInput] = React.useState(initialSearchParam)
  const [debouncedSearch, setDebouncedSearch] = React.useState(
    initialSearchParam.trim()
  )
  const [pageIndex, setPageIndex] = React.useState(0)
  const [showMobileFilters, setShowMobileFilters] = React.useState(
    Boolean(safeInitialCourse || safeInitialSubject || safeInitialType)
  )
  const [showMobileSearch, setShowMobileSearch] = React.useState(
    Boolean(initialSearchParam.trim())
  )

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPageIndex(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const canQuery = Boolean(instituteId) && !isTransitioning

  const coursesQuery = useStudentCourses(instituteId, canQuery)
  const courseDetailQuery = useStudentCourseDetail(
    instituteId,
    courseId || null,
    canQuery && Boolean(courseId)
  )

  /**
   * Fetch backend-filtered exams scoped to institute, course, subject, type, and search.
   * For exact counts across grouped tabs (`available` + `in_progress`, `missed` + `cancelled`),
   * we load up to 100 matching records; when total > 100 we fall back to backend-paginated
   * server calls for single-status tabs and hide cross-tab counts so counts never mislead.
   */
  const summaryQuery = useStudentExams(
    instituteId,
    {
      course_id: courseId || undefined,
      subject_id: subjectId || undefined,
      type: typeFilter || undefined,
      search: debouncedSearch || undefined,
      limit: 100,
      offset: 0,
    },
    canQuery
  )

  const backendTotal = summaryQuery.data?.pagination.total ?? 0
  const exceedsSingleBatch = backendTotal > 100

  const serverTabStatus =
    activeTab === "upcoming"
      ? "upcoming"
      : activeTab === "completed"
        ? "completed"
        : undefined

  const paginatedQuery = useStudentExams(
    instituteId,
    {
      course_id: courseId || undefined,
      subject_id: subjectId || undefined,
      type: typeFilter || undefined,
      status: serverTabStatus,
      search: debouncedSearch || undefined,
      limit: EXAM_PAGE_SIZE,
      offset: pageIndex * EXAM_PAGE_SIZE,
    },
    canQuery && exceedsSingleBatch
  )

  const courseOptions = React.useMemo<ExamFilterOption[]>(() => {
    const map = new Map<string, ExamFilterOption>()
    for (const enrollment of coursesQuery.data ?? []) {
      if (enrollment.course) {
        map.set(enrollment.course.id, {
          id: enrollment.course.id,
          name: enrollment.course.name,
          code: enrollment.course.code,
        })
      }
    }
    for (const exam of summaryQuery.data?.exams ?? []) {
      for (const course of exam.courses) {
        if (!map.has(course.id)) {
          map.set(course.id, {
            id: course.id,
            name: course.name,
            code: course.code,
          })
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [coursesQuery.data, summaryQuery.data?.exams])

  const subjectOptions = React.useMemo<ExamFilterOption[]>(() => {
    const map = new Map<string, ExamFilterOption>()
    if (courseId && courseDetailQuery.data?.subjects) {
      for (const subject of courseDetailQuery.data.subjects) {
        map.set(subject.id, {
          id: subject.id,
          name: subject.name,
          code: subject.code,
        })
      }
    }
    for (const exam of summaryQuery.data?.exams ?? []) {
      for (const subject of exam.subjects) {
        if (!map.has(subject.id)) {
          map.set(subject.id, {
            id: subject.id,
            name: subject.name,
            code: subject.code,
          })
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [courseId, courseDetailQuery.data, summaryQuery.data?.exams])

  const tabCounts = React.useMemo(() => {
    if (!summaryQuery.data || exceedsSingleBatch) {
      return null
    }
    return computeExamTabCounts(summaryQuery.data.exams)
  }, [summaryQuery.data, exceedsSingleBatch])

  const filteredBatchExams = React.useMemo(() => {
    const exams = summaryQuery.data?.exams ?? []
    return exams.filter((exam) => examMatchesTab(exam, activeTab))
  }, [summaryQuery.data?.exams, activeTab])

  const visibleExams = React.useMemo(() => {
    if (exceedsSingleBatch) {
      const serverExams = paginatedQuery.data?.exams ?? []
      return serverTabStatus
        ? serverExams
        : serverExams.filter((exam) => examMatchesTab(exam, activeTab))
    }
    const start = pageIndex * EXAM_PAGE_SIZE
    return filteredBatchExams.slice(start, start + EXAM_PAGE_SIZE)
  }, [
    exceedsSingleBatch,
    paginatedQuery.data?.exams,
    serverTabStatus,
    activeTab,
    filteredBatchExams,
    pageIndex,
  ])

  const totalForCurrentTab = exceedsSingleBatch
    ? (paginatedQuery.data?.pagination.total ?? 0)
    : filteredBatchExams.length
  const totalPages = Math.max(1, Math.ceil(totalForCurrentTab / EXAM_PAGE_SIZE))

  const activeQuery = exceedsSingleBatch ? paginatedQuery : summaryQuery
  const isLoading =
    summaryQuery.isLoading || (exceedsSingleBatch && paginatedQuery.isLoading)
  const isFetching = summaryQuery.isFetching || paginatedQuery.isFetching
  const errorMeta = activeQuery.isError ? mapExamError(activeQuery.error) : null

  const hasActiveFilters = Boolean(
    courseId ||
      subjectId ||
      typeFilter ||
      searchInput.trim() ||
      activeTab !== "all"
  )

  const handleTabChange = (nextTab: ExamTabId) => {
    setActiveTab(nextTab)
    setPageIndex(0)
  }

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId)
    setSubjectId("")
    setPageIndex(0)
  }

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId)
    setPageIndex(0)
  }

  const handleTypeChange = (nextType: ExaminationType | "") => {
    setTypeFilter(nextType)
    setPageIndex(0)
  }

  const handleClearFilters = () => {
    setActiveTab("all")
    setCourseId("")
    setSubjectId("")
    setTypeFilter("")
    setSearchInput("")
    setDebouncedSearch("")
    setPageIndex(0)
  }

  const handleRefresh = () => {
    void summaryQuery.refetch()
    if (exceedsSingleBatch) {
      void paginatedQuery.refetch()
    }
  }

  const rangeStart =
    totalForCurrentTab === 0 ? 0 : pageIndex * EXAM_PAGE_SIZE + 1
  const rangeEnd = Math.min(
    totalForCurrentTab,
    (pageIndex + 1) * EXAM_PAGE_SIZE
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop breadcrumb + refresh icon matching reference screenshot */}
      <div className="hidden items-center justify-between gap-3 lg:flex">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link href="/exams" className="hover:text-foreground">
            Examinations
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-foreground">My Examinations</span>
        </nav>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handleRefresh}
          disabled={isFetching}
          aria-label="Refresh examinations"
          className="rounded-full text-muted-foreground hover:text-foreground"
        >
          <RotateCwIcon
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden="true"
          />
        </Button>
      </div>

      {/* Heading row (desktop full heading / mobile compact back + title + icons) */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 lg:flex-col lg:items-start lg:gap-0.5">
          <Link
            href="/home"
            aria-label="Back to Home"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
              <span className="lg:hidden">Examinations</span>
              <span className="hidden lg:inline">My Examinations</span>
            </h1>
            <p className="hidden text-sm text-muted-foreground lg:block">
              View your upcoming, available and completed examinations
            </p>
          </div>
        </div>

        {/* Mobile filter/search/refresh triggers matching phone mockup */}
        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle examination filters"
            aria-pressed={showMobileFilters}
            onClick={() => setShowMobileFilters((prev) => !prev)}
            className={cn(showMobileFilters && "bg-primary-soft text-primary")}
          >
            <FilterIcon className="size-4.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle examination search"
            aria-pressed={showMobileSearch}
            onClick={() => setShowMobileSearch((prev) => !prev)}
            className={cn(showMobileSearch && "bg-primary-soft text-primary")}
          >
            <SearchIcon className="size-4.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Tabs + Filters Bar */}
      <ExamFiltersBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        tabCounts={tabCounts}
        courseId={courseId}
        onCourseChange={handleCourseChange}
        subjectId={subjectId}
        onSubjectChange={handleSubjectChange}
        typeFilter={typeFilter}
        onTypeFilterChange={handleTypeChange}
        search={searchInput}
        onSearchChange={setSearchInput}
        courseOptions={courseOptions}
        subjectOptions={subjectOptions}
        subjectsLoading={courseDetailQuery.isLoading}
        hasActiveFilters={hasActiveFilters}
        showMobileFilters={showMobileFilters}
        showMobileSearch={showMobileSearch}
        onClear={handleClearFilters}
      />

      {/* Practice separation hint when viewing formal exams */}
      {isLoading ? (
        <div className="space-y-3" aria-label="Loading examinations" role="status">
          {[0, 1, 2, 3].map((idx) => (
            <Card key={idx}>
              <CardContent className="p-4 sm:px-5">
                <div className="flex items-center gap-4">
                  <div className="hidden size-12 shrink-0 animate-pulse rounded-xl bg-muted sm:block" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-2/5 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-3/5 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="hidden h-6 w-28 animate-pulse rounded-md bg-muted sm:block" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={handleRefresh}
          isRetrying={isFetching}
        />
      ) : visibleExams.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <DashboardSectionEmpty
              icon={ClipboardListIcon}
              tone="purple"
              title={
                hasActiveFilters
                  ? "No matching examinations"
                  : "No examinations scheduled yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing or adjusting your selected status tab, course, subject, type, or search query."
                  : "Your published offline and online competitive examinations will appear here once scheduled by your institute."
              }
            />
            {hasActiveFilters ? (
              <div className="mt-4 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  Reset filters
                </Button>
              </div>
            ) : (
              <div className="mt-4 flex justify-center">
                <Link
                  href="/exams/practice"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Looking for practice tests? Open Practice Tests →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {exceedsSingleBatch && !serverTabStatus ? (
            <div className="rounded-xl border border-info/25 bg-info-soft/40 px-3.5 py-2 text-xs text-info-soft-foreground">
              Showing matches within the current page of {backendTotal}{" "}
              examinations. Use course, subject, type, or search filters to
              narrow further.
            </div>
          ) : null}

          <div className="space-y-3" role="list" aria-label="Examinations list">
            {visibleExams.map((exam) => (
              <div key={exam.id} role="listitem">
                <ExamCard exam={exam} timeZone={timeZone} />
              </div>
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex flex-col items-center justify-between gap-2 pt-2 sm:flex-row">
              <p className="text-xs text-muted-foreground tabular-nums">
                Showing {rangeStart}–{rangeEnd} of {totalForCurrentTab}{" "}
                examinations
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pageIndex === 0 || isFetching}
                  onClick={() => setPageIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ChevronLeftIcon className="size-4" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <span className="px-2 text-xs font-medium text-muted-foreground tabular-nums">
                  Page {pageIndex + 1} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pageIndex + 1 >= totalPages || isFetching}
                  onClick={() =>
                    setPageIndex((prev) => Math.min(totalPages - 1, prev + 1))
                  }
                >
                  <span>Next</span>
                  <ChevronRightIcon className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
