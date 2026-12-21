"use client"

import { CalendarIcon, GlobeIcon, GraduationCapIcon } from "lucide-react"

import { StudentAvatar } from "@/components/common/student-avatar"
import { Badge } from "@/components/ui/badge"
import {
  formatInstituteTodayLabel,
  getInstituteGreeting,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import type {
  StudentContextEnrollment,
  StudentInstituteContext,
} from "@/features/institutes/types"

type WelcomeOverviewProps = {
  student: StudentInstituteContext["student"]
  institute: StudentInstituteContext["institute"]
  enrollments: StudentContextEnrollment[]
}

export function WelcomeOverview({
  student,
  institute,
  enrollments,
}: WelcomeOverviewProps) {
  const safeTimeZone = resolveSafeTimeZone(institute.timezone)
  const greeting = getInstituteGreeting(safeTimeZone)
  const todayLabel = formatInstituteTodayLabel(safeTimeZone)
  const studentFullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")

  const activeCount = enrollments.filter(
    (item) => item.status === "active"
  ).length
  const onHoldCount = enrollments.filter(
    (item) => item.status !== "active"
  ).length

  return (
    <section
      aria-labelledby="dashboard-greeting-title"
      className="space-y-3"
    >
      {/* Compact greeting row (avoids oversized welcome banner) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <StudentAvatar
            name={studentFullName}
            photoUrl={student.photo_url}
            size="md"
            className="size-11"
          />
          <div className="min-w-0">
            <h1
              id="dashboard-greeting-title"
              className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
            >
              {greeting}, {student.first_name}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="size-3.5" aria-hidden="true" />
                {todayLabel}
              </span>
              <span aria-hidden="true" className="text-border">
                •
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <GlobeIcon className="size-3" aria-hidden="true" />
                {safeTimeZone}
              </span>
              <span aria-hidden="true" className="hidden text-border sm:inline">
                •
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {student.student_code}
              </span>
            </div>
          </div>
        </div>

        {enrollments.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 pl-14 sm:shrink-0 sm:pl-0">
            <Badge variant="default" className="tabular-nums">
              <GraduationCapIcon className="size-3" aria-hidden="true" />
              <span>
                {activeCount} Active{" "}
                {activeCount === 1 ? "Course" : "Courses"}
              </span>
            </Badge>
            {onHoldCount > 0 ? (
              <Badge variant="warning" className="tabular-nums">
                {onHoldCount} On hold
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Course enrollments & assigned batches */}
      {enrollments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card px-3.5 py-3 text-xs text-muted-foreground">
          No active or on-hold course enrollments are currently linked to your
          profile at {institute.name}.
        </div>
      ) : (
        <div
          className={
            enrollments.length === 1
              ? "grid grid-cols-1 gap-2.5"
              : "grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {enrollments.map((enrollment) => {
            const isActive = enrollment.status === "active"
            return (
              <div
                key={enrollment.enrollment_id}
                className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card px-3.5 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.03)] dark:shadow-none"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {enrollment.course?.name ?? "Enrolled Course"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[
                        enrollment.course?.code,
                        enrollment.branch?.name,
                        enrollment.enrollment_code,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "Enrollment details"}
                    </p>
                  </div>
                  <Badge
                    variant={isActive ? "success" : "warning"}
                    className="shrink-0 px-2 py-0.5 text-[11px] capitalize"
                  >
                    {enrollment.status.replace(/_/g, " ")}
                  </Badge>
                </div>

                {enrollment.batches.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {enrollment.batches.map((assignment) => (
                      <Badge
                        key={assignment.assignment_id}
                        variant="info"
                        className="px-2 py-0.5 text-[11px] font-medium"
                      >
                        <span>
                          {assignment.batch?.name ?? "Assigned Batch"}
                        </span>
                        {assignment.roll_number ? (
                          <span className="font-mono opacity-80 tabular-nums">
                            ({assignment.roll_number})
                          </span>
                        ) : null}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    No active batch assigned yet
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
