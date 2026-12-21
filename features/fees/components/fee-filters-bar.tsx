"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FeeAgreement } from "@/features/fees/types"
import { getUniqueCourseOptionsFromAgreements } from "@/features/fees/utils"

type StatusOption = {
  value: string
  label: string
}

type FeeFiltersBarProps = {
  idPrefix: string
  agreements: FeeAgreement[]
  courseId: string
  onCourseChange: (value: string) => void
  agreementId?: string
  onAgreementChange?: (value: string) => void
  status?: string
  statusLabel?: string
  statusOptions?: readonly StatusOption[]
  onStatusChange?: (value: string) => void
  fromDate: string
  onFromDateChange: (value: string) => void
  toDate: string
  onToDateChange: (value: string) => void
  onClear: () => void
  hasActiveFilters: boolean
  hasInvalidRange: boolean
}

export function FeeFiltersBar({
  idPrefix,
  agreements,
  courseId,
  onCourseChange,
  agreementId = "",
  onAgreementChange,
  status = "",
  statusLabel = "Status",
  statusOptions,
  onStatusChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onClear,
  hasActiveFilters,
  hasInvalidRange,
}: FeeFiltersBarProps) {
  const courseOptions = getUniqueCourseOptionsFromAgreements(agreements)
  const filteredAgreements = courseId
    ? agreements.filter((a) => a.enrollment.course?.id === courseId)
    : agreements

  const showAgreementFilter = Boolean(onAgreementChange && agreements.length > 1)
  const showStatusFilter = Boolean(onStatusChange && statusOptions?.length)

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-course`} className="text-xs">
              Course
            </Label>
            <select
              id={`${idPrefix}-course`}
              value={courseId}
              onChange={(event) => onCourseChange(event.target.value)}
              className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <option value="">All courses</option>
              {courseOptions.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.code})
                </option>
              ))}
            </select>
          </div>

          {showAgreementFilter ? (
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-agreement`} className="text-xs">
                Fee agreement
              </Label>
              <select
                id={`${idPrefix}-agreement`}
                value={agreementId}
                onChange={(event) => onAgreementChange?.(event.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="">All agreements</option>
                {filteredAgreements.map((agreement) => (
                  <option key={agreement.id} value={agreement.id}>
                    {agreement.enrollment.course?.name ?? "Course"} —{" "}
                    {agreement.enrollment.enrollment_code}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {showStatusFilter ? (
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-status`} className="text-xs">
                {statusLabel}
              </Label>
              <select
                id={`${idPrefix}-status`}
                value={status}
                onChange={(event) => onStatusChange?.(event.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="">All statuses</option>
                {statusOptions?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-from`} className="text-xs">
              From date
            </Label>
            <Input
              id={`${idPrefix}-from`}
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => onFromDateChange(event.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-to`} className="text-xs">
              To date
            </Label>
            <Input
              id={`${idPrefix}-to`}
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => onToDateChange(event.target.value)}
              className="tabular-nums"
            />
          </div>

          {hasActiveFilters ? (
            <div className="flex items-end sm:col-span-2 lg:col-span-1">
              <Button
                type="button"
                variant="outline"
                onClick={onClear}
                className="w-full sm:w-auto"
              >
                Clear filters
              </Button>
            </div>
          ) : null}
        </div>

        {hasInvalidRange ? (
          <p
            role="alert"
            className="mt-2.5 text-xs font-medium text-error-soft-foreground"
          >
            Start date must be on or before end date.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
