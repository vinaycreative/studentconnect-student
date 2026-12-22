"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  CalendarClockIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  MapPinIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import type { DashboardLecture } from "@/features/dashboard/types"
import {
  DASHBOARD_UPCOMING_LECTURES_PREVIEW,
  formatInstituteDate,
  formatInstituteTodayLabel,
  formatLectureStatus,
  formatLectureTimeRange,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"

type TodaysScheduleCardProps = {
  timeZone: string
  isLoading: boolean
  schedule?: {
    today: string
    upcoming_through: string
    today_lectures: DashboardLecture[]
    upcoming_lectures: DashboardLecture[]
  }
}

export function TodaysScheduleCard({
  timeZone,
  isLoading,
  schedule,
}: TodaysScheduleCardProps) {
  const [showAllUpcoming, setShowAllUpcoming] = React.useState(false)
  const safeTimeZone = resolveSafeTimeZone(timeZone)
  const todayLabel = schedule?.today
    ? (formatInstituteDate(schedule.today, safeTimeZone, {
        includeWeekday: true,
        includeYear: true,
      }) ?? formatInstituteTodayLabel(safeTimeZone))
    : formatInstituteTodayLabel(safeTimeZone)

  const todayLectures = schedule?.today_lectures ?? []
  const upcomingLectures = schedule?.upcoming_lectures ?? []
  const visibleUpcoming = showAllUpcoming
    ? upcomingLectures
    : upcomingLectures.slice(0, DASHBOARD_UPCOMING_LECTURES_PREVIEW)
  const upcomingThroughLabel = schedule?.upcoming_through
    ? formatInstituteDate(schedule.upcoming_through, safeTimeZone, {
        includeYear: false,
      })
    : null

  return (
    <Card role="region" aria-labelledby="todays-schedule-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
            aria-hidden="true"
          >
            <CalendarClockIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="todays-schedule-title">
              Today&apos;s Schedule
            </CardTitle>
            <CardDescription className="truncate text-xs">
              {todayLabel} ({safeTimeZone})
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <Link
            href="/learn"
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Open Learn</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : (
          <>
            {/* Today's lectures */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Today
                </p>
                {todayLectures.length > 0 ? (
                  <Badge variant="default" className="px-2 py-0.5 text-[10px] tabular-nums">
                    {todayLectures.length}{" "}
                    {todayLectures.length === 1 ? "lecture" : "lectures"}
                  </Badge>
                ) : null}
              </div>

              {todayLectures.length === 0 ? (
                <DashboardSectionEmpty
                  icon={CalendarClockIcon}
                  tone="primary"
                  title="No lectures scheduled today"
                  description="You have a clear schedule for today. Check upcoming classes below."
                />
              ) : (
                <ul className="space-y-2">
                  {todayLectures.map((lecture) => (
                    <LectureRow
                      key={lecture.id}
                      lecture={lecture}
                      timeZone={safeTimeZone}
                      showDate={false}
                    />
                  ))}
                </ul>
              )}
            </div>

            {/* Upcoming lectures */}
            <div className="space-y-2 border-t border-border pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Upcoming Lectures
                  {upcomingThroughLabel
                    ? ` (through ${upcomingThroughLabel})`
                    : ""}
                </p>
                {upcomingLectures.length > 0 ? (
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {upcomingLectures.length} scheduled
                  </span>
                ) : null}
              </div>

              {upcomingLectures.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                  No upcoming lectures scheduled in this window.
                </p>
              ) : (
                <>
                  <ul className="space-y-2">
                    {visibleUpcoming.map((lecture) => (
                      <LectureRow
                        key={lecture.id}
                        lecture={lecture}
                        timeZone={safeTimeZone}
                        showDate
                      />
                    ))}
                  </ul>
                  {upcomingLectures.length >
                  DASHBOARD_UPCOMING_LECTURES_PREVIEW ? (
                    <button
                      type="button"
                      onClick={() => setShowAllUpcoming((prev) => !prev)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {showAllUpcoming ? (
                        <>
                          <ChevronUpIcon className="size-3.5" aria-hidden="true" />
                          <span>Show fewer</span>
                        </>
                      ) : (
                        <>
                          <ChevronDownIcon className="size-3.5" aria-hidden="true" />
                          <span>
                            Show all {upcomingLectures.length} upcoming
                          </span>
                        </>
                      )}
                    </button>
                  ) : null}
                </>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function LectureRow({
  lecture,
  timeZone,
  showDate,
}: {
  lecture: DashboardLecture
  timeZone: string
  showDate: boolean
}) {
  const statusMeta = formatLectureStatus(lecture.status)
  const heading =
    lecture.subject?.name ??
    lecture.title ??
    lecture.course?.name ??
    "Scheduled Lecture"
  const secondaryTitle =
    lecture.subject?.name && lecture.title && lecture.title !== lecture.subject.name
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

  return (
    <li className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-subtle p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {heading}
          </p>
          {secondaryTitle ? (
            <p className="truncate text-xs text-muted-foreground">
              {secondaryTitle}
            </p>
          ) : null}
        </div>
        <Badge
          variant={statusMeta.variant}
          className="shrink-0 px-2 py-0.5 text-[10px]"
        >
          {statusMeta.label}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <ClockIcon className="size-3 shrink-0" aria-hidden="true" />
          {dateLabel ? `${dateLabel} • ` : ""}
          {timeRange}
        </span>
        {lecture.faculty?.name ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <UserRoundIcon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{lecture.faculty.name}</span>
          </span>
        ) : null}
        {lecture.location?.name ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPinIcon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{lecture.location.name}</span>
          </span>
        ) : null}
      </div>

      {contextMeta ? (
        <p className="truncate text-[11px] text-muted-foreground">
          {contextMeta}
        </p>
      ) : null}
    </li>
  )
}
