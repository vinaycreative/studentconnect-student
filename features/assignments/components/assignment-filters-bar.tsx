"use client"

import { SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type {
  AssignmentGroupTab,
  AssignmentStatusFilter,
} from "@/features/assignments/types"
import {
  ASSIGNMENT_GROUP_TABS,
  ASSIGNMENT_STATUS_FILTER_OPTIONS,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

type SelectOption = {
  id: string
  name: string
  code?: string | null
}

type AssignmentFiltersBarProps = {
  activeTab: AssignmentGroupTab
  onTabChange: (tab: AssignmentGroupTab) => void
  tabCounts: Record<AssignmentGroupTab, number>
  courseId: string
  onCourseChange: (value: string) => void
  subjectId: string
  onSubjectChange: (value: string) => void
  statusFilter: AssignmentStatusFilter | ""
  onStatusFilterChange: (value: AssignmentStatusFilter | "") => void
  search: string
  onSearchChange: (value: string) => void
  courseOptions: SelectOption[]
  subjectOptions: SelectOption[]
  subjectsLoading?: boolean
  hasActiveFilters: boolean
  showMobileFilters: boolean
  showMobileSearch: boolean
  onClear: () => void
}

export function AssignmentFiltersBar({
  activeTab,
  onTabChange,
  tabCounts,
  courseId,
  onCourseChange,
  subjectId,
  onSubjectChange,
  statusFilter,
  onStatusFilterChange,
  search,
  onSearchChange,
  courseOptions,
  subjectOptions,
  subjectsLoading = false,
  hasActiveFilters,
  showMobileFilters,
  showMobileSearch,
  onClear,
}: AssignmentFiltersBarProps) {
  return (
    <div className="space-y-3">
      {/* Status pill tabs matching reference layout */}
      <div
        role="tablist"
        aria-label="Filter assignments by lifecycle group"
        className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {ASSIGNMENT_GROUP_TABS.map((tab) => {
          const active = activeTab === tab.id
          const count = tabCounts[tab.id]
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                active
                  ? "bg-primary text-primary-foreground shadow-xs dark:shadow-none"
                  : "border border-border bg-card text-foreground hover:border-primary/35 hover:bg-primary-soft/50"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "tabular-nums",
                  active
                    ? "text-primary-foreground/90"
                    : "text-muted-foreground"
                )}
              >
                ({count})
              </span>
            </button>
          )
        })}
      </div>

      {/* Desktop inline filter bar + Mobile toggleable search/filter rows */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <div
          className={cn(
            "grid grid-cols-1 gap-2.5 sm:col-span-2 sm:grid-cols-3 lg:col-span-8",
            !showMobileFilters && "hidden lg:grid"
          )}
        >
          <select
            aria-label="Filter by course"
            value={courseId}
            onChange={(event) => onCourseChange(event.target.value)}
            className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">All Courses</option>
            {courseOptions.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code ? `${course.name} (${course.code})` : course.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={subjectId}
            disabled={subjectsLoading && subjectOptions.length === 0}
            onChange={(event) => onSubjectChange(event.target.value)}
            className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none disabled:opacity-60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">
              {subjectsLoading && subjectOptions.length === 0
                ? "Loading subjects..."
                : "All Subjects"}
            </option>
            {subjectOptions.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.code
                  ? `${subject.name} (${subject.code})`
                  : subject.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by submission status"
            value={statusFilter}
            onChange={(event) =>
              onStatusFilterChange(
                event.target.value as AssignmentStatusFilter | ""
              )
            }
            className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">All Statuses</option>
            {ASSIGNMENT_STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div
          className={cn(
            "relative sm:col-span-2 lg:col-span-4",
            !showMobileSearch && "hidden lg:block"
          )}
        >
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search assignments"
            value={search}
            maxLength={120}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search assignments..."
            className="h-10 pr-9 pl-9"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="min-h-8 px-2.5 text-xs"
          >
            <XIcon className="size-3.5" aria-hidden="true" />
            <span>Clear filters</span>
          </Button>
        </div>
      ) : null}
    </div>
  )
}
