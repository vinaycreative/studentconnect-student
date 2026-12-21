"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRightIcon, FileCheck2Icon } from "lucide-react"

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
} from "@/features/dashboard/components/section-state"
import { AssignmentCard } from "@/features/assignments/components/assignment-card"
import { useStudentAssignments } from "@/features/assignments/hooks/use-assignments-data"
import {
  deduplicateAssignments,
  mapAssignmentError,
} from "@/features/assignments/utils"

export function CourseAssignmentsSection({
  instituteId,
  courseId,
  timeZone,
  enabled = true,
}: {
  instituteId: string | null | undefined
  courseId: string
  timeZone: string
  enabled?: boolean
}) {
  const [nowMs, setNowMs] = React.useState(() => Date.now())

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const assignmentsQuery = useStudentAssignments(
    instituteId,
    {
      course_id: courseId,
      limit: 5,
      offset: 0,
    },
    Boolean(instituteId) && enabled
  )

  const assignments = React.useMemo(
    () => deduplicateAssignments(assignmentsQuery.data?.assignments ?? []),
    [assignmentsQuery.data?.assignments]
  )
  const totalCount =
    assignmentsQuery.data?.pagination.total ?? assignments.length
  const viewAllHref = `/learn/assignments?course=${encodeURIComponent(courseId)}`

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileCheck2Icon className="size-4 text-primary" aria-hidden="true" />
          <span>
            Assignments
            {assignmentsQuery.isSuccess && totalCount > 0
              ? ` (${totalCount})`
              : ""}
          </span>
        </CardTitle>
        <CardDescription className="text-xs">
          Published assignments, deadlines, and submission status for this
          course
        </CardDescription>
        <CardAction>
          <Link
            href={viewAllHref}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>View all</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {assignmentsQuery.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : assignmentsQuery.isError ? (
          <DashboardSectionError
            title="Could not load course assignments"
            message={mapAssignmentError(assignmentsQuery.error).message}
            retryable={mapAssignmentError(assignmentsQuery.error).retryable}
            onRetry={() => void assignmentsQuery.refetch()}
            isRetrying={assignmentsQuery.isFetching}
          />
        ) : assignments.length === 0 ? (
          <DashboardSectionEmpty
            icon={FileCheck2Icon}
            tone="purple"
            title="No assignments published yet"
            description="Published assignments for this course will appear here."
          />
        ) : (
          <div className="space-y-2">
            {assignments.map((assignment) => (
              <AssignmentCard
                key={assignment.id}
                assignment={assignment}
                timeZone={timeZone}
                nowMs={nowMs}
                compact
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
