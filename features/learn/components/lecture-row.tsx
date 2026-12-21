"use client"

import {
  ChevronRightIcon,
  ClockIcon,
  MapPinIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { LectureItem } from "@/features/learn/types"
import {
  formatInstituteDate,
  formatLectureStatus,
  formatLectureTimeRange,
} from "@/features/learn/utils"
import { cn } from "@/lib/utils"

type LectureRowProps = {
  lecture: LectureItem
  timeZone: string
  showDate?: boolean
  onSelect?: (lecture: LectureItem) => void
}

export function LectureRow({
  lecture,
  timeZone,
  showDate = false,
  onSelect,
}: LectureRowProps) {
  const statusMeta = formatLectureStatus(lecture.status)
  const isCancelled = lecture.status.toLowerCase() === "cancelled"
  const isRescheduled = lecture.status.toLowerCase() === "rescheduled"
  const isLive = lecture.status.toLowerCase() === "in_progress"

  const heading =
    lecture.subject?.name ??
    lecture.title ??
    lecture.course?.name ??
    "Scheduled Lecture"
  const secondaryTitle =
    lecture.subject?.name &&
    lecture.title &&
    lecture.title !== lecture.subject.name
      ? lecture.title
      : null
  const dateLabel = showDate
    ? formatInstituteDate(lecture.starts_at, timeZone, {
        includeWeekday: true,
        includeYear: false,
      })
    : null
  const timeRange = formatLectureTimeRange(
    lecture.starts_at,
    lecture.ends_at,
    timeZone
  )
  const contextMeta = [lecture.course?.name, lecture.batch?.name]
    .filter(Boolean)
    .join(" • ")

  const content = (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-sm font-semibold text-foreground",
              isCancelled && "line-through opacity-75"
            )}
          >
            {heading}
          </p>
          {secondaryTitle ? (
            <p
              className={cn(
                "truncate text-xs text-muted-foreground",
                isCancelled && "line-through"
              )}
            >
              {secondaryTitle}
            </p>
          ) : null}
        </div>
        <Badge
          variant={statusMeta.variant}
          className="shrink-0 px-2.5 py-0.5 text-[11px]"
        >
          {statusMeta.label}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
          {dateLabel ? `${dateLabel} • ` : ""}
          {timeRange}
        </span>
        {lecture.faculty?.name ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <UserRoundIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{lecture.faculty.name}</span>
          </span>
        ) : null}
        {lecture.location?.name ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPinIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{lecture.location.name}</span>
          </span>
        ) : null}
      </div>

      {contextMeta ? (
        <p className="truncate text-[11px] text-muted-foreground">
          {contextMeta}
        </p>
      ) : null}
    </div>
  )

  const containerClasses = cn(
    "flex w-full items-center gap-2 rounded-xl border p-3.5 text-left transition-colors duration-150",
    isCancelled
      ? "border-error/25 bg-error-soft/30"
      : isRescheduled
        ? "border-warning/30 bg-warning-soft/25"
        : isLive
          ? "border-primary/30 bg-primary-soft/50"
          : "border-border bg-surface-subtle"
  )

  if (onSelect) {
    return (
      <li>
        <button
          type="button"
          onClick={() => onSelect(lecture)}
          className={cn(
            containerClasses,
            "min-h-11 outline-none hover:border-primary/35 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/40"
          )}
        >
          {content}
          <ChevronRightIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </li>
    )
  }

  return <li className={containerClasses}>{content}</li>
}
