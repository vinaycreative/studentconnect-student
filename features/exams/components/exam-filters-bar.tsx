"use client"

import { ChevronDownIcon, SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type {
  ExaminationType,
  ExamFilterOption,
  ExamTabCounts,
  ExamTabId,
} from "@/features/exams/types"
import { EXAM_TABS, EXAM_TYPE_FILTER_OPTIONS } from "@/features/exams/utils"
import { cn } from "@/lib/utils"

type ExamFiltersBarProps = {
  activeTab: ExamTabId
  onTabChange: (tab: ExamTabId) => void
  tabCounts: ExamTabCounts | null
  courseId: string
  onCourseChange: (courseId: string) => void
  subjectId: string
  onSubjectChange: (subjectId: string) => void
  typeFilter: ExaminationType | ""
  onTypeFilterChange: (type: ExaminationType | "") => void
  search: string
  onSearchChange: (value: string) => void
  courseOptions: ExamFilterOption[]
  subjectOptions: ExamFilterOption[]
  subjectsLoading?: boolean
  hasActiveFilters: boolean
  showMobileFilters: boolean
  showMobileSearch: boolean
  onClear: () => void
}

export function ExamFiltersBar({
  activeTab,
  onTabChange,
  tabCounts,
  courseId,
  onCourseChange,
  subjectId,
  onSubjectChange,
  typeFilter,
  onTypeFilterChange,
  search,
  onSearchChange,
  courseOptions,
  subjectOptions,
  subjectsLoading = false,
  hasActiveFilters,
  showMobileFilters,
  showMobileSearch,
  onClear,
}: ExamFiltersBarProps) {
  return (
    <div className="space-y-3">
      {/* Status lifecycle pill tabs matching reference screenshot */}
      <div
        role="tablist"
        aria-label="Examination status filter"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:inline-flex sm:max-w-full sm:rounded-xl sm:border sm:border-border sm:bg-surface-subtle sm:p-1 [&::-webkit-scrollbar]:hidden"
      >
        {EXAM_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          const count = tabCounts ? tabCounts[tab.id] : null
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                isActive
                  ? "bg-primary font-semibold text-primary-foreground shadow-xs dark:shadow-none"
                  : "border border-border bg-card text-foreground/80 hover:bg-muted hover:text-foreground sm:border-transparent sm:bg-transparent sm:hover:bg-card"
              )}
            >
              <span>{tab.label}</span>
              {count !== null ? (
                <span
                  className={cn(
                    "tabular-nums",
                    isActive
                      ? "text-primary-foreground/90"
                      : "text-muted-foreground"
                  )}
                >
                  ({count})
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      {/* Filters & Search row (always visible on desktop, toggleable on mobile) */}
      <div
        className={cn(
          "flex-col gap-2.5 lg:flex lg:flex-row lg:items-center",
          showMobileFilters || showMobileSearch ? "flex" : "hidden"
        )}
      >
        {/* Dropdown selects */}
        <div
          className={cn(
            "grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:shrink-0 lg:items-center lg:gap-2.5",
            !showMobileFilters && "hidden lg:flex"
          )}
        >
          <FilterSelect
            ariaLabel="Filter by course"
            value={courseId}
            onChange={onCourseChange}
            placeholder="All Courses"
            options={courseOptions.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
          />

          <FilterSelect
            ariaLabel="Filter by subject"
            value={subjectId}
            onChange={onSubjectChange}
            placeholder={subjectsLoading ? "Loading subjects..." : "All Subjects"}
            disabled={subjectsLoading && subjectOptions.length === 0}
            options={subjectOptions.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
          />

          <FilterSelect
            ariaLabel="Filter by examination type"
            value={typeFilter}
            onChange={(value) =>
              onTypeFilterChange(value as ExaminationType | "")
            }
            placeholder="All Types"
            options={EXAM_TYPE_FILTER_OPTIONS.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
          />
        </div>

        {/* Search input */}
        <div
          className={cn(
            "relative flex-1",
            !showMobileSearch && "hidden lg:block"
          )}
        >
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            maxLength={100}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search examinations..."
            aria-label="Search examinations"
            className="h-10 rounded-xl bg-card pl-10 pr-9 text-sm"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="shrink-0 self-start text-muted-foreground hover:text-foreground lg:self-center"
          >
            <XIcon className="size-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function FilterSelect({
  ariaLabel,
  value,
  onChange,
  placeholder,
  options,
  disabled = false,
}: {
  ariaLabel: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  options: Array<{ value: string; label: string }>
  disabled?: boolean
}) {
  return (
    <div className="relative min-w-0 lg:w-44">
      <select
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none rounded-xl border border-input bg-card pr-9 pl-3.5 text-sm font-medium text-foreground shadow-xs outline-none transition-colors hover:border-primary/35 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-55 dark:shadow-none"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  )
}
