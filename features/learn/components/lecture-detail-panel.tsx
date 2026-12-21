"use client"

import * as React from "react"
import Link from "next/link"
import {
  BookOpenIcon,
  Building2Icon,
  CalendarIcon,
  ClockIcon,
  LayersIcon,
  MapPinIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import type { LectureItem } from "@/features/learn/types"
import {
  formatInstituteDate,
  formatLectureStatus,
  formatLectureTimeRange,
} from "@/features/learn/utils"
import { cn } from "@/lib/utils"

type LectureDetailPanelProps = {
  lecture: LectureItem | null
  timeZone: string
  onClose: () => void
}

export function LectureDetailPanel({
  lecture,
  timeZone,
  onClose,
}: LectureDetailPanelProps) {
  const closeButtonRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    if (!lecture) {
      return
    }
    const previousFocus = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [lecture, onClose])

  if (!lecture) {
    return null
  }

  const statusMeta = formatLectureStatus(lecture.status)
  const isCancelled = lecture.status.toLowerCase() === "cancelled"
  const heading =
    lecture.subject?.name ??
    lecture.title ??
    lecture.course?.name ??
    "Scheduled Lecture"
  const dateLabel =
    formatInstituteDate(lecture.starts_at, timeZone, {
      includeWeekday: true,
      includeYear: true,
    }) ?? "Date TBD"
  const timeRange = formatLectureTimeRange(
    lecture.starts_at,
    lecture.ends_at,
    timeZone
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lecture-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-lg sm:max-w-lg sm:rounded-2xl dark:shadow-none">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
          <div className="min-w-0 space-y-1.5">
            <Badge variant={statusMeta.variant} className="px-2.5 py-0.5 text-[11px]">
              {statusMeta.label}
            </Badge>
            <h2
              id="lecture-detail-title"
              className={cn(
                "text-lg font-semibold leading-snug tracking-tight text-foreground",
                isCancelled && "line-through opacity-80"
              )}
            >
              {heading}
            </h2>
            {lecture.subject?.name &&
            lecture.title &&
            lecture.title !== lecture.subject.name ? (
              <p className="text-sm text-muted-foreground">{lecture.title}</p>
            ) : null}
          </div>
          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close lecture details"
            className="shrink-0"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <DetailTile
              icon={CalendarIcon}
              label="Date"
              value={dateLabel}
              tabular
            />
            <DetailTile
              icon={ClockIcon}
              label={`Time (${timeZone})`}
              value={timeRange}
              tabular
            />
            <DetailTile
              icon={UserRoundIcon}
              label="Faculty"
              value={lecture.faculty?.name ?? "To be assigned"}
              subValue={lecture.faculty?.professor_code ?? undefined}
            />
            <DetailTile
              icon={MapPinIcon}
              label="Classroom / Location"
              value={lecture.location?.name ?? "To be announced"}
              subValue={lecture.location?.code ?? undefined}
            />
            <DetailTile
              icon={BookOpenIcon}
              label="Course"
              value={lecture.course?.name ?? "—"}
              subValue={lecture.course?.code ?? undefined}
            />
            <DetailTile
              icon={LayersIcon}
              label="Batch"
              value={lecture.batch?.name ?? "—"}
              subValue={lecture.batch?.code ?? undefined}
            />
          </div>

          {lecture.branch ? (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
              <Building2Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>
                Branch:{" "}
                <strong className="font-medium text-foreground">
                  {lecture.branch.name}
                </strong>
                {lecture.branch.code ? ` (${lecture.branch.code})` : ""}
              </span>
            </div>
          ) : null}

          <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            Attendance is recorded separately by your institute and is not
            inferred from lecture status.
          </p>
        </div>

        {/* Footer links */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface-subtle/60 px-4 py-3 sm:px-6">
          {lecture.course ? (
            <Link
              href={`/learn/courses/${encodeURIComponent(lecture.course.id)}`}
              onClick={onClose}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View Course
            </Link>
          ) : null}
          {lecture.batch ? (
            <Link
              href={`/learn/batches/${encodeURIComponent(lecture.batch.id)}`}
              onClick={onClose}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              View Batch
            </Link>
          ) : null}
          <Button type="button" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  )
}

function DetailTile({
  icon: Icon,
  label,
  value,
  subValue,
  tabular,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  subValue?: string
  tabular?: boolean
}) {
  return (
    <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </p>
      <p
        className={cn(
          "mt-1 truncate text-sm font-semibold text-foreground",
          tabular && "tabular-nums"
        )}
      >
        {value}
      </p>
      {subValue ? (
        <p className="truncate font-mono text-[11px] text-muted-foreground">
          {subValue}
        </p>
      ) : null}
    </div>
  )
}
