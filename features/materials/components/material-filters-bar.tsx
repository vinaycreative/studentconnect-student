"use client"

import { SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { AcademicMaterialResourceType } from "@/features/materials/types"
import { RESOURCE_TYPE_OPTIONS } from "@/features/materials/utils"

type SelectOption = {
  id: string
  name: string
  code?: string | null
}

type MaterialFiltersBarProps = {
  search: string
  onSearchChange: (value: string) => void
  courseId: string
  onCourseChange: (value: string) => void
  subjectId: string
  onSubjectChange: (value: string) => void
  resourceType: AcademicMaterialResourceType | ""
  onResourceTypeChange: (value: AcademicMaterialResourceType | "") => void
  courseOptions: SelectOption[]
  subjectOptions: SelectOption[]
  hasActiveFilters: boolean
  onClear: () => void
  subjectsLoading?: boolean
}

export function MaterialFiltersBar({
  search,
  onSearchChange,
  courseId,
  onCourseChange,
  subjectId,
  onSubjectChange,
  resourceType,
  onResourceTypeChange,
  courseOptions,
  subjectOptions,
  hasActiveFilters,
  onClear,
  subjectsLoading = false,
}: MaterialFiltersBarProps) {
  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          {/* Keyword search */}
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
            <Label htmlFor="materials-search" className="text-xs">
              Search
            </Label>
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="materials-search"
                type="search"
                value={search}
                maxLength={200}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search title, description, or link..."
                className="pr-9 pl-9"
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

          {/* Course filter */}
          <div className="space-y-1.5 lg:col-span-3">
            <Label htmlFor="materials-course" className="text-xs">
              Course
            </Label>
            <select
              id="materials-course"
              value={courseId}
              onChange={(event) => onCourseChange(event.target.value)}
              className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="">All enrolled courses</option>
              {courseOptions.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code ? `${course.name} (${course.code})` : course.name}
                </option>
              ))}
            </select>
          </div>

          {/* Subject filter */}
          <div className="space-y-1.5 lg:col-span-3">
            <Label htmlFor="materials-subject" className="text-xs">
              Subject
            </Label>
            <select
              id="materials-subject"
              value={subjectId}
              disabled={subjectsLoading && subjectOptions.length === 0}
              onChange={(event) => onSubjectChange(event.target.value)}
              className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none disabled:opacity-60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="">
                {subjectsLoading && subjectOptions.length === 0
                  ? "Loading subjects..."
                  : "All subjects"}
              </option>
              {subjectOptions.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code
                    ? `${subject.name} (${subject.code})`
                    : subject.name}
                </option>
              ))}
            </select>
          </div>

          {/* Resource type filter */}
          <div className="space-y-1.5 lg:col-span-2">
            <Label htmlFor="materials-type" className="text-xs">
              Type
            </Label>
            <select
              id="materials-type"
              value={resourceType}
              onChange={(event) =>
                onResourceTypeChange(
                  event.target.value as AcademicMaterialResourceType | ""
                )
              }
              className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="">All types</option>
              {RESOURCE_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-1.5">
            {RESOURCE_TYPE_OPTIONS.map((option) => {
              const active = resourceType === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onResourceTypeChange(active ? "" : option.value)
                  }
                  className={
                    active
                      ? "inline-flex min-h-8 items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      : "inline-flex min-h-8 items-center rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/35 hover:bg-primary-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  }
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {hasActiveFilters ? (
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
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
