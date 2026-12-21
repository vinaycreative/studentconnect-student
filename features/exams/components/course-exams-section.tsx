"use client"

import Link from "next/link"
import { ArrowRightIcon, ClipboardListIcon } from "lucide-react"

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
import { ExamCard } from "@/features/exams/components/exam-card"
import { useStudentExams } from "@/features/exams/hooks/use-exams-data"
import { mapExamError } from "@/features/exams/utils"

export function CourseExamsSection({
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
  const examsQuery = useStudentExams(
    instituteId,
    {
      course_id: courseId,
      limit: 5,
      offset: 0,
    },
    Boolean(instituteId) && enabled
  )

  const exams = examsQuery.data?.exams ?? []
  const totalCount = examsQuery.data?.pagination.total ?? exams.length
  const viewAllHref = `/exams?course=${encodeURIComponent(courseId)}`

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ClipboardListIcon
            className="size-4 text-primary"
            aria-hidden="true"
          />
          <span>
            Examinations
            {examsQuery.isSuccess && totalCount > 0 ? ` (${totalCount})` : ""}
          </span>
        </CardTitle>
        <CardDescription className="text-xs">
          Scheduled offline and online competitive examinations for this course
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
        {examsQuery.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
        ) : examsQuery.isError ? (
          <DashboardSectionError
            title="Could not load course examinations"
            message={mapExamError(examsQuery.error).message}
            retryable={mapExamError(examsQuery.error).retryable}
            onRetry={() => void examsQuery.refetch()}
            isRetrying={examsQuery.isFetching}
          />
        ) : exams.length === 0 ? (
          <DashboardSectionEmpty
            icon={ClipboardListIcon}
            tone="purple"
            title="No examinations scheduled yet"
            description="Official offline and online competitive examinations for this course will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {exams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} timeZone={timeZone} compact />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
