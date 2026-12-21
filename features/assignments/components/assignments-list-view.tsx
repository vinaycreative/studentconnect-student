"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeftIcon,
  FileTextIcon,
  FilterIcon,
  SearchIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useStudentCourseDetail,
  useStudentCourses,
} from "@/features/learn/hooks/use-learn-data"
import { AssignmentCard } from "@/features/assignments/components/assignment-card"
import { AssignmentFiltersBar } from "@/features/assignments/components/assignment-filters-bar"
import { useStudentAssignments } from "@/features/assignments/hooks/use-assignments-data"
import type {
  AssignmentGroupTab,
  AssignmentStatusFilter,
} from "@/features/assignments/types"
import {
  assignmentMatchesGroupTab,
  deduplicateAssignments,
  mapAssignmentError,
  resolveSafeTimeZone,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const VALID_STATUS_FILTERS = new Set<AssignmentStatusFilter>([
  "not_submitted",
  "submitted",
  "returned",
  "evaluated",
  "late",
])

const LIST_LIMIT = 100

export function AssignmentsListView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const searchParams = useSearchParams()

  if (!activeInstituteId) {
    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Assignments
          </h1>
          <p className="text-sm text-muted-foreground">
            View and submit your course assignments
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
    <AssignmentsListContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      timeZone={resolveSafeTimeZone(institute?.timezone)}
      initialCourseParam={searchParams.get("course") ?? ""}
      initialSubjectParam={searchParams.get("subject") ?? ""}
      initialStatusParam={searchParams.get("status") ?? ""}
    />
  )
}

function AssignmentsListContent({
  instituteId,
  isTransitioning,
  timeZone,
  initialCourseParam,
  initialSubjectParam,
  initialStatusParam,
}: {
  instituteId: string
  isTransitioning: boolean
  timeZone: string
  initialCourseParam: string
  initialSubjectParam: string
  initialStatusParam: string
}) {
  const safeInitialCourse = UUID_PATTERN.test(initialCourseParam)
    ? initialCourseParam
    : ""
  const safeInitialSubject = UUID_PATTERN.test(initialSubjectParam)
    ? initialSubjectParam
    : ""
  const safeInitialStatus = VALID_STATUS_FILTERS.has(
    initialStatusParam as AssignmentStatusFilter
  )
    ? (initialStatusParam as AssignmentStatusFilter)
    : ""

  const [courseId, setCourseId] = React.useState(safeInitialCourse)
  const [subjectId, setSubjectId] = React.useState(safeInitialSubject)
  const [statusFilter, setStatusFilter] = React.useState<
    AssignmentStatusFilter | ""
  >(safeInitialStatus)
  const [activeTab, setActiveTab] = React.useState<AssignmentGroupTab>("all")
  const [search, setSearch] = React.useState("")
  const [showMobileFilters, setShowMobileFilters] = React.useState(
    Boolean(safeInitialCourse || safeInitialSubject || safeInitialStatus)
  )
  const [showMobileSearch, setShowMobileSearch] = React.useState(false)
  const [nowMs, setNowMs] = React.useState(() => Date.now())

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const canQuery = Boolean(instituteId) && !isTransitioning

  const coursesQuery = useStudentCourses(instituteId, canQuery)
  const courseDetailQuery = useStudentCourseDetail(
    instituteId,
    courseId || null,
    canQuery && Boolean(courseId)
  )

  const assignmentsQuery = useStudentAssignments(
    instituteId,
    {
      course_id: courseId || undefined,
      subject_id: subjectId || undefined,
      submission_status: statusFilter || undefined,
      limit: LIST_LIMIT,
      offset: 0,
    },
    canQuery
  )

  const courseOptions = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string; code?: string | null }>()
    for (const enrollment of coursesQuery.data ?? []) {
      if (enrollment.course) {
        map.set(enrollment.course.id, {
          id: enrollment.course.id,
          name: enrollment.course.name,
          code: enrollment.course.code,
        })
      }
    }
    for (const assignment of assignmentsQuery.data?.assignments ?? []) {
      for (const course of assignment.courses) {
        if (!map.has(course.id)) {
          map.set(course.id, {
            id: course.id,
            name: course.name,
            code: course.code,
          })
        }
      }
    }
    return Array.from(map.values())
  }, [coursesQuery.data, assignmentsQuery.data?.assignments])

  const subjectOptions = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string; code?: string | null }>()
    if (courseId && courseDetailQuery.data?.subjects) {
      for (const subject of courseDetailQuery.data.subjects) {
        map.set(subject.id, {
          id: subject.id,
          name: subject.name,
          code: subject.code,
        })
      }
    }
    for (const assignment of assignmentsQuery.data?.assignments ?? []) {
      if (assignment.subject && !map.has(assignment.subject.id)) {
        map.set(assignment.subject.id, {
          id: assignment.subject.id,
          name: assignment.subject.name,
          code: assignment.subject.code,
        })
      }
    }
    return Array.from(map.values())
  }, [courseId, courseDetailQuery.data, assignmentsQuery.data?.assignments])

  const allAssignments = React.useMemo(
    () => deduplicateAssignments(assignmentsQuery.data?.assignments ?? []),
    [assignmentsQuery.data?.assignments]
  )

  const tabCounts = React.useMemo<Record<AssignmentGroupTab, number>>(() => {
    const counts: Record<AssignmentGroupTab, number> = {
      all: allAssignments.length,
      pending: 0,
      submitted: 0,
      evaluated: 0,
      overdue: 0,
    }
    for (const assignment of allAssignments) {
      if (assignmentMatchesGroupTab(assignment, "pending", nowMs)) {
        counts.pending += 1
      }
      if (assignmentMatchesGroupTab(assignment, "submitted", nowMs)) {
        counts.submitted += 1
      }
      if (assignmentMatchesGroupTab(assignment, "evaluated", nowMs)) {
        counts.evaluated += 1
      }
      if (assignmentMatchesGroupTab(assignment, "overdue", nowMs)) {
        counts.overdue += 1
      }
    }
    return counts
  }, [allAssignments, nowMs])

  const filteredAssignments = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return allAssignments.filter((assignment) => {
      if (!assignmentMatchesGroupTab(assignment, activeTab, nowMs)) {
        return false
      }
      if (!query) {
        return true
      }
      const haystack = [
        assignment.title,
        assignment.description ?? "",
        assignment.subject?.name ?? "",
        ...assignment.courses.map((course) => course.name),
        ...assignment.faculty.map((member) => member.name),
        assignment.author?.name ?? "",
      ]
        .join(" ")
        .toLowerCase()
      return haystack.includes(query)
    })
  }, [allAssignments, activeTab, search, nowMs])

  const totalBackendCount = assignmentsQuery.data?.pagination.total ?? 0
  const hasMoreThanLoaded = totalBackendCount > allAssignments.length
  const hasActiveFilters = Boolean(
    courseId || subjectId || statusFilter || search.trim() || activeTab !== "all"
  )

  const handleClearFilters = () => {
    setCourseId("")
    setSubjectId("")
    setStatusFilter("")
    setSearch("")
    setActiveTab("all")
  }

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId)
    setSubjectId("")
  }

  const errorMeta = assignmentsQuery.isError
    ? mapAssignmentError(assignmentsQuery.error)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/learn" className="hover:text-foreground">
          Learn
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Assignments</span>
      </nav>

      {/* Desktop heading / Mobile compact header matching reference */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 lg:flex-col lg:items-start lg:gap-0.5">
          <Link
            href="/learn"
            aria-label="Back to Learn"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeftIcon className="size-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
              Assignments
            </h1>
            <p className="hidden text-sm text-muted-foreground lg:block">
              View and submit your course assignments
            </p>
          </div>
        </div>

        {/* Mobile filter / search icon triggers matching phone mockup */}
        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle assignment filters"
            aria-pressed={showMobileFilters}
            onClick={() => setShowMobileFilters((prev) => !prev)}
            className={cn(
              showMobileFilters && "bg-primary-soft text-primary"
            )}
          >
            <FilterIcon className="size-4.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle assignment search"
            aria-pressed={showMobileSearch}
            onClick={() => setShowMobileSearch((prev) => !prev)}
            className={cn(
              showMobileSearch && "bg-primary-soft text-primary"
            )}
          >
            <SearchIcon className="size-4.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <AssignmentFiltersBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabCounts={tabCounts}
        courseId={courseId}
        onCourseChange={handleCourseChange}
        subjectId={subjectId}
        onSubjectChange={setSubjectId}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        search={search}
        onSearchChange={setSearch}
        courseOptions={courseOptions}
        subjectOptions={subjectOptions}
        subjectsLoading={courseDetailQuery.isLoading}
        hasActiveFilters={hasActiveFilters}
        showMobileFilters={showMobileFilters}
        showMobileSearch={showMobileSearch}
        onClear={handleClearFilters}
      />

      {hasMoreThanLoaded ? (
        <div className="rounded-xl border border-info/25 bg-info-soft/40 px-3.5 py-2 text-xs text-info-soft-foreground">
          Showing the {allAssignments.length} most recently published
          assignments out of {totalBackendCount}. Filter by course, subject, or
          status to narrow your results.
        </div>
      ) : null}

      {assignmentsQuery.isLoading ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void assignmentsQuery.refetch()}
          isRetrying={assignmentsQuery.isFetching}
        />
      ) : filteredAssignments.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <DashboardSectionEmpty
              icon={FileTextIcon}
              tone="purple"
              title={
                hasActiveFilters
                  ? "No matching assignments"
                  : "No assignments published yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing or adjusting your selected tab, course, subject, status, or search term."
                  : "Published assignments for your enrolled courses and batches will appear here."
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
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3" role="list" aria-label="Assignments list">
          {filteredAssignments.map((assignment) => (
            <div key={assignment.id} role="listitem">
              <AssignmentCard
                assignment={assignment}
                timeZone={timeZone}
                nowMs={nowMs}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
