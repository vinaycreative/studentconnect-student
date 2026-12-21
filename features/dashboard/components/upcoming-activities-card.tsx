"use client"

import Link from "next/link"
import {
  ArrowRightIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ClockIcon,
  FileTextIcon,
  LayersIcon,
  LockIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
  DashboardSectionUnavailable,
} from "@/features/dashboard/components/section-state"
import type { DashboardPracticeTestsResult } from "@/features/dashboard/types"
import {
  formatInstituteDateTime,
  formatPercentage,
  formatPracticeStatus,
  mapDashboardSectionError,
} from "@/features/dashboard/utils"
import { cn } from "@/lib/utils"

type UpcomingActivitiesCardProps = {
  timeZone: string
  academicEnabled: boolean
  practiceTests: {
    data?: DashboardPracticeTestsResult
    isLoading: boolean
    isError: boolean
    error: unknown
    isFetching: boolean
    refetch: () => void
  }
}

export function UpcomingActivitiesCard({
  timeZone,
  academicEnabled,
  practiceTests,
}: UpcomingActivitiesCardProps) {
  const mappedError = practiceTests.isError
    ? mapDashboardSectionError(practiceTests.error)
    : null
  const items = practiceTests.data?.items ?? []
  const total = practiceTests.data?.total ?? 0

  return (
    <Card aria-labelledby="upcoming-activities-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-soft text-purple-soft-foreground"
            aria-hidden="true"
          >
            <ClipboardListIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="upcoming-activities-title">
              Upcoming Activities
            </CardTitle>
            <CardDescription className="text-xs">
              Practice tests, assignments, and official exams
            </CardDescription>
          </div>
        </div>
        {academicEnabled ? (
          <CardAction>
            <Link
              href="/exams"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>View all</span>
              <ArrowRightIcon className="size-3.5" aria-hidden="true" />
            </Link>
          </CardAction>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Practice Tests (REAL mounted read-only API; strictly separated per Decision [003]) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Practice Tests
              </p>
              <Badge variant="info" className="px-2 py-0.5 text-[10px]">
                Practice Only
              </Badge>
            </div>
            {academicEnabled && total > items.length ? (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                Showing {items.length} of {total}
              </span>
            ) : null}
          </div>

          {!academicEnabled ? (
            <DashboardSectionUnavailable
              reason="disabled"
              title="Practice tests are not enabled"
              description="Academics is not enabled for this institute."
            />
          ) : practiceTests.isLoading ? (
            <DashboardSectionSkeleton rows={2} />
          ) : mappedError ? (
            <DashboardSectionError
              title={mappedError.title}
              message={mappedError.message}
              retryable={mappedError.retryable}
              onRetry={practiceTests.refetch}
              isRetrying={practiceTests.isFetching}
            />
          ) : items.length === 0 ? (
            <DashboardSectionEmpty
              icon={ClipboardCheckIcon}
              tone="purple"
              title="No active practice tests"
              description="Open practice tests assigned to your active enrollments will appear here."
            />
          ) : (
            <ul className="space-y-2">
              {items.map((test) => {
                const statusMeta = formatPracticeStatus(test.status)
                const endsAt = formatInstituteDateTime(
                  test.availability_ends_at,
                  timeZone
                )
                const subjectSummary = test.subjects
                  .map((subject) => subject.title)
                  .join(", ")

                return (
                  <li key={test.id}>
                    <Link
                      href="/exams"
                      className="flex flex-col gap-2 rounded-xl border border-border bg-surface-subtle p-3 transition-colors outline-none hover:border-primary/30 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {test.name}
                          </p>
                          <Badge
                            variant={statusMeta.variant}
                            className="px-2 py-0.5 text-[11px]"
                          >
                            {statusMeta.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                          {subjectSummary ? (
                            <span className="truncate">{subjectSummary}</span>
                          ) : null}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <LayersIcon className="size-3" aria-hidden="true" />
                            {test.total_questions} Qs • {test.maximum_marks} marks
                          </span>
                          {test.duration_minutes !== null ? (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <ClockIcon className="size-3" aria-hidden="true" />
                              {test.duration_minutes} min
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                          {endsAt ? <span>Closes {endsAt}</span> : null}
                          <span className="tabular-nums">
                            {test.remaining_attempts === null
                              ? "Unlimited attempts"
                              : `${test.remaining_attempts} ${
                                  test.remaining_attempts === 1
                                    ? "attempt"
                                    : "attempts"
                                } left`}
                          </span>
                          {test.personal_best_percentage !== null ? (
                            <span className="font-medium text-foreground tabular-nums">
                              Best {formatPercentage(test.personal_best_percentage)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <ArrowRightIcon
                        className="hidden size-4 shrink-0 text-muted-foreground sm:block"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}

          {academicEnabled && items.length > 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Read-only discovery active; starting or submitting practice
              attempts requires upcoming backend attempt APIs.
            </p>
          ) : null}
        </div>

        {/* Assignments & Formal Exams (strictly separated; APIs pending) */}
        <div className="space-y-2 border-t border-border pt-3.5">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Assignments &amp; Official Exams
            </p>
            <Badge variant="secondary" className="px-2 py-0.5 text-[10px]">
              Official
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <UnavailableRow
              icon={academicEnabled ? FileTextIcon : LockIcon}
              title="Assignments & Deadlines"
              statusLabel={academicEnabled ? "API pending" : "Not enabled"}
              detail={
                academicEnabled
                  ? "Pending submissions & feedback"
                  : "Academics disabled"
              }
              href={academicEnabled ? "/learn" : undefined}
            />
            <UnavailableRow
              icon={academicEnabled ? ClipboardListIcon : LockIcon}
              title="Official Exam Schedules"
              statusLabel={academicEnabled ? "API pending" : "Not enabled"}
              detail={
                academicEnabled
                  ? "Offline & online competitive exams"
                  : "Academics disabled"
              }
              href={academicEnabled ? "/exams" : undefined}
            />
          </div>

          {academicEnabled ? (
            <div className="pt-0.5">
              <Link
                href="/learn"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "min-h-9 px-2 text-xs text-muted-foreground"
                )}
              >
                <span>Attendance &amp; coursework live in Learn</span>
                <ArrowRightIcon className="size-3" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

function UnavailableRow({
  icon: Icon,
  title,
  statusLabel,
  detail,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  statusLabel: string
  detail: string
  href?: string
}) {
  const content = (
    <div className="flex min-w-0 items-center justify-between gap-2.5 rounded-xl border border-border/80 bg-surface-subtle px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">
            {title}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{detail}</p>
        </div>
      </div>
      <Badge variant="secondary" className="shrink-0 px-2 py-0.5 text-[10px]">
        {statusLabel}
      </Badge>
    </div>
  )

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-xl outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
      >
        {content}
      </Link>
    )
  }

  return content
}
