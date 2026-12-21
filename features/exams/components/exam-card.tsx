"use client"

import Link from "next/link"
import {
  BarChart3Icon,
  CalendarIcon,
  ChevronRightIcon,
  ClockIcon,
  HourglassIcon,
  LandmarkIcon,
  MonitorIcon,
} from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  ExamAvailabilityBadge,
  ExamParticipationBadge,
  ExamTypeBadge,
} from "@/features/exams/components/exam-status-badge"
import type { StudentExam } from "@/features/exams/types"
import {
  formatCourseSubjectLine,
  formatDurationLabel,
  formatExamScheduleDate,
  formatExamTimeRange,
  formatMarksNumber,
  getExamDurationMinutes,
} from "@/features/exams/utils"
import { cn } from "@/lib/utils"

export function ExamCard({
  exam,
  timeZone,
  compact = false,
}: {
  exam: StudentExam
  timeZone: string
  compact?: boolean
}) {
  const isOnline = exam.examination_type === "online_competitive"
  const isAvailableAction =
    exam.availability_status === "available" ||
    exam.availability_status === "in_progress"
  const detailHref = `/exams/${encodeURIComponent(exam.id)}`
  const courseSubjectLine = formatCourseSubjectLine(exam)
  const dateLabel = formatExamScheduleDate(exam, timeZone)
  const timeRangeLabel = formatExamTimeRange(
    exam.scheduled_start_at,
    exam.scheduled_end_at,
    timeZone
  )
  const durationLabel = formatDurationLabel(getExamDurationMinutes(exam), {
    compact: true,
  })
  const marksLabel =
    exam.maximum_marks > 0
      ? `${formatMarksNumber(exam.maximum_marks)} marks`
      : null
  const showParticipationBadge =
    exam.participation_status &&
    exam.participation_status !== "eligible" &&
    exam.participation_status !== "pending"

  const Icon = isOnline ? MonitorIcon : LandmarkIcon

  return (
    <Link
      href={detailHref}
      className={cn(
        "group block rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all duration-150 outline-none hover:border-primary/35 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring/40 dark:shadow-none",
        compact ? "p-3.5" : "p-4 sm:px-5 sm:py-4"
      )}
    >
      <div className="flex items-start justify-between gap-3 sm:items-center sm:gap-4">
        {/* Left: Icon tile (desktop & compact tablets) + Main Content */}
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          <div
            className={cn(
              "hidden size-12 shrink-0 items-center justify-center rounded-xl sm:flex",
              compact && "sm:size-10",
              isOnline
                ? "bg-primary-soft text-primary"
                : "border border-border/70 bg-surface-subtle text-foreground/75"
            )}
            aria-hidden="true"
          >
            <Icon className={compact ? "size-5" : "size-5.5"} strokeWidth={1.9} />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Title */}
            <div className="min-w-0">
              <p
                className={cn(
                  "truncate font-semibold text-foreground transition-colors group-hover:text-primary",
                  compact ? "text-sm" : "text-[15px] sm:text-base"
                )}
              >
                {exam.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-[13px]">
                {courseSubjectLine}
              </p>
            </div>

            {/* Mobile badges row (matching phone reference layout) */}
            <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
              <ExamTypeBadge
                examinationType={exam.examination_type}
                className="px-2 py-0.5 text-[11px]"
              />
              <ExamAvailabilityBadge
                status={exam.availability_status}
                className="px-2 py-0.5 text-[11px]"
              />
              {showParticipationBadge ? (
                <ExamParticipationBadge status={exam.participation_status} />
              ) : null}
            </div>

            {/* Metadata row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{dateLabel}</span>
              </span>

              {timeRangeLabel ? (
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{timeRangeLabel}</span>
                </span>
              ) : null}

              {durationLabel ? (
                <span className="inline-flex items-center gap-1.5">
                  <HourglassIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{durationLabel}</span>
                </span>
              ) : null}

              {marksLabel && !compact ? (
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{marksLabel}</span>
                </span>
              ) : null}

              {exam.participant_count > 1 ? (
                <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {exam.participant_count} enrollments
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Right: Badges + Action / Chevron */}
        <div className="flex shrink-0 items-center gap-3 self-center">
          <div className="hidden flex-col items-end gap-2 sm:flex">
            <div className="flex items-center gap-2">
              <ExamTypeBadge examinationType={exam.examination_type} />
              <ExamAvailabilityBadge status={exam.availability_status} />
              {showParticipationBadge ? (
                <ExamParticipationBadge status={exam.participation_status} />
              ) : null}
            </div>

            {isAvailableAction && !compact ? (
              <span
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "h-9 min-w-[112px] rounded-lg px-4 text-xs font-semibold"
                )}
              >
                View Details
              </span>
            ) : null}
          </div>

          {!isAvailableAction || compact ? (
            <ChevronRightIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          ) : (
            <ChevronRightIcon
              className="size-5 shrink-0 text-muted-foreground sm:hidden"
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </Link>
  )
}
