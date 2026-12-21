"use client"

import Link from "next/link"
import { ArrowRightIcon, CalendarClockIcon } from "lucide-react"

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
import { DashboardSectionUnavailable } from "@/features/dashboard/components/section-state"
import {
  formatInstituteTodayLabel,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { cn } from "@/lib/utils"

type TodaysScheduleCardProps = {
  timeZone: string
  academicEnabled: boolean
}

export function TodaysScheduleCard({
  timeZone,
  academicEnabled,
}: TodaysScheduleCardProps) {
  const safeTimeZone = resolveSafeTimeZone(timeZone)
  const todayLabel = formatInstituteTodayLabel(safeTimeZone)

  return (
    <Card aria-labelledby="todays-schedule-title">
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
          <Badge variant={academicEnabled ? "info" : "secondary"}>
            {academicEnabled ? "API pending" : "Unavailable"}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent>
        {!academicEnabled ? (
          <DashboardSectionUnavailable
            reason="disabled"
            title="Schedule is not enabled"
            description="Academics is not enabled for this institute, so lecture schedules are unavailable."
          />
        ) : (
          <DashboardSectionUnavailable
            reason="pending_api"
            icon={CalendarClockIcon}
            title="Lecture schedule service not available yet"
            description="Subject, course, batch, timing, and faculty details will appear here automatically once the student timetable API is launched."
            action={
              <Link
                href="/learn"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "sm" }),
                  "min-h-9"
                )}
              >
                <span>Open Learn</span>
                <ArrowRightIcon className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
        )}
      </CardContent>
    </Card>
  )
}
