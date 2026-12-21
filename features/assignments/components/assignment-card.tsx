"use client"

import Link from "next/link"
import {
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  PaperclipIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { AssignmentStatusBadge } from "@/features/assignments/components/assignment-status-badge"
import type { AcademicAssignment } from "@/features/assignments/types"
import {
  formatDeadlineRelative,
  formatInstituteDate,
  formatInstituteDateTime,
  formatMarksScore,
  getFacultySummary,
  isAssignmentOverdue,
  isSubmissionEvaluated,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

export function AssignmentCard({
  assignment,
  timeZone,
  nowMs,
  compact = false,
}: {
  assignment: AcademicAssignment
  timeZone: string
  nowMs: number
  compact?: boolean
}) {
  const isClosed = assignment.status !== "published"
  const overdue = isAssignmentOverdue(assignment, nowMs)
  const deadlineRel = formatDeadlineRelative(assignment.due_at, nowMs)
  const dueDateLabel = formatInstituteDateTime(assignment.due_at, timeZone)
  const publishedLabel = formatInstituteDate(assignment.published_at, timeZone, {
    includeYear: true,
  })
  const facultyName = getFacultySummary(assignment)
  const courseNames = assignment.courses.map((course) => course.name).join(", ")
  const hasMultipleEnrollments = assignment.submission_statuses.length > 1
  const singleSubmission =
    assignment.submissions.length === 1 ? assignment.submissions[0]! : null
  const evaluatedSubmission =
    assignment.submissions.find((sub) => isSubmissionEvaluated(sub)) ?? null
  const hasAnyLate =
    assignment.submission_statuses.some((entry) => entry.is_late) ||
    assignment.submissions.some((sub) => sub.is_late)

  const displayStatus = (() => {
    if (assignment.submission_status === "multiple") {
      return "multiple"
    }
    if (
      assignment.submission_statuses.length === 1 &&
      assignment.submission_statuses[0]
    ) {
      return assignment.submission_statuses[0].status
    }
    return assignment.submission_status
  })()

  const tileToneClass =
    displayStatus === "evaluated"
      ? "bg-info-soft text-info-soft-foreground"
      : displayStatus === "submitted"
        ? "bg-success-soft text-success-soft-foreground"
        : overdue
          ? "bg-error-soft text-error-soft-foreground"
          : "bg-purple-soft text-purple-soft-foreground"

  return (
    <Link
      href={`/learn/assignments/${encodeURIComponent(assignment.id)}`}
      className={cn(
        "group block rounded-2xl border border-border bg-card transition-all duration-150 outline-none hover:border-primary/35 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring/40 dark:hover:shadow-none",
        compact ? "p-3" : "p-4"
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: icon + assignment metadata */}
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div
            className={cn(
              "flex shrink-0 items-center justify-center rounded-xl",
              compact ? "size-9" : "size-10",
              tileToneClass
            )}
            aria-hidden="true"
          >
            <FileTextIcon className={compact ? "size-4" : "size-5"} />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className={cn(
                  "truncate font-semibold text-foreground transition-colors group-hover:text-primary",
                  compact ? "text-sm" : "text-sm sm:text-base"
                )}
              >
                {assignment.title}
              </h3>
              {/* Mobile status pill sits inline/top */}
              <div className="flex items-center gap-1.5 sm:hidden">
                <AssignmentStatusBadge
                  status={displayStatus}
                  isOverdue={overdue}
                  isClosed={isClosed}
                  className="px-2 py-0.5 text-[10px]"
                />
                {hasAnyLate ? (
                  <Badge
                    variant="error"
                    className="px-2 py-0.5 text-[10px]"
                  >
                    Late
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              {courseNames ? (
                <span className="truncate font-medium text-foreground/85">
                  {courseNames}
                </span>
              ) : null}
              {courseNames && assignment.subject ? (
                <span aria-hidden="true" className="text-border">
                  •
                </span>
              ) : null}
              {assignment.subject ? (
                <span className="truncate">{assignment.subject.name}</span>
              ) : null}
              {hasMultipleEnrollments ? (
                <Badge
                  variant="outline"
                  className="px-1.5 py-0 text-[10px] font-medium"
                >
                  {assignment.submission_statuses.length} enrollments
                </Badge>
              ) : null}
            </div>

            {!compact ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                {facultyName ? <span>By {facultyName}</span> : null}
                {facultyName && publishedLabel ? (
                  <span aria-hidden="true" className="text-border">
                    •
                  </span>
                ) : null}
                {publishedLabel ? (
                  <span className="tabular-nums">
                    Published {publishedLabel}
                  </span>
                ) : null}
                {assignment.attachments.length > 0 ? (
                  <>
                    <span aria-hidden="true" className="text-border">
                      •
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <PaperclipIcon className="size-3" aria-hidden="true" />
                      {assignment.attachments.length}
                    </span>
                  </>
                ) : null}
                {assignment.submission_mode === "offline" ? (
                  <>
                    <span aria-hidden="true" className="text-border">
                      •
                    </span>
                    <span>Offline only</span>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right: status pill + deadline / score summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:shrink-0 sm:flex-col sm:items-end sm:gap-1 sm:border-t-0 sm:pt-0 sm:text-right">
          <div className="hidden items-center gap-1.5 sm:flex">
            {hasAnyLate ? (
              <Badge variant="error" className="px-2 py-0.5 text-[10px]">
                Late
              </Badge>
            ) : null}
            {isClosed && displayStatus !== "not_submitted" ? (
              <Badge variant="secondary" className="px-2 py-0.5 text-[10px]">
                Closed
              </Badge>
            ) : null}
            <AssignmentStatusBadge
              status={displayStatus}
              isOverdue={overdue}
              isClosed={isClosed}
            />
          </div>

          {/* Primary status detail line */}
          {evaluatedSubmission ? (
            <p className="text-xs font-semibold text-foreground tabular-nums">
              Score:{" "}
              {formatMarksScore(
                evaluatedSubmission.marks_obtained,
                assignment.max_marks
              )}
            </p>
          ) : singleSubmission && singleSubmission.status === "submitted" ? (
            <p className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
              <CheckCircle2Icon
                className="size-3 shrink-0 text-success"
                aria-hidden="true"
              />
              <span>
                Submitted{" "}
                {formatInstituteDateTime(
                  singleSubmission.submitted_at,
                  timeZone
                ) ?? ""}
              </span>
            </p>
          ) : deadlineRel &&
            (displayStatus === "not_submitted" ||
              displayStatus === "returned" ||
              displayStatus === "multiple") ? (
            <p
              className={cn(
                "inline-flex items-center gap-1 text-xs font-semibold tabular-nums",
                deadlineRel.isOverdue
                  ? "text-error"
                  : deadlineRel.isUrgent
                    ? "text-warning-soft-foreground"
                    : "text-muted-foreground"
              )}
            >
              <ClockIcon className="size-3 shrink-0" aria-hidden="true" />
              <span>{deadlineRel.label}</span>
            </p>
          ) : dueDateLabel ? (
            <p className="text-xs text-muted-foreground tabular-nums">
              Due {dueDateLabel}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">No deadline</p>
          )}

          {/* Secondary metadata line: due timestamp & max marks */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums sm:flex-col sm:items-end sm:gap-0.5">
            {dueDateLabel &&
            (displayStatus === "not_submitted" ||
              displayStatus === "returned" ||
              displayStatus === "multiple") ? (
              <span>{dueDateLabel}</span>
            ) : null}
            {assignment.max_marks !== null && !evaluatedSubmission ? (
              <span>Max: {assignment.max_marks} marks</span>
            ) : null}
            {assignment.max_marks !== null && evaluatedSubmission ? (
              <span>Max: {assignment.max_marks} marks</span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  )
}
