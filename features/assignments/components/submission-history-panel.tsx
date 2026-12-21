"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertTriangleIcon,
  AwardIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  LockIcon,
  MessageSquareTextIcon,
  RotateCcwIcon,
  SendIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { AssignmentAttachmentList } from "@/features/assignments/components/assignment-attachment-list"
import { FilePreviewModal } from "@/features/materials/components/file-preview-modal"
import { useAcademicFileAccess } from "@/features/materials/hooks/use-materials-data"
import type { AcademicFileSummary } from "@/features/materials/types"
import { useStudentAssignmentSubmissionDetail } from "@/features/assignments/hooks/use-assignments-data"
import type {
  AcademicAssignment,
  AssignmentSubmissionSummary,
} from "@/features/assignments/types"
import {
  formatInstituteDateTime,
  formatMarksScore,
  getSubmissionEligibility,
  isSubmissionEvaluated,
  mapAssignmentError,
  toAcademicFileSummaryFromSubmission,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

type SubmissionHistoryPanelProps = {
  instituteId: string
  assignment: AcademicAssignment
  enrollmentId: string
  enrollmentLabel: string | null
  submissionSummary: AssignmentSubmissionSummary | null
  timeZone: string
}

export function SubmissionHistoryPanel({
  instituteId,
  assignment,
  enrollmentId,
  enrollmentLabel,
  submissionSummary,
  timeZone,
}: SubmissionHistoryPanelProps) {
  const [previewFile, setPreviewFile] =
    React.useState<AcademicFileSummary | null>(null)
  const fileAccess = useAcademicFileAccess(instituteId)

  const detailQuery = useStudentAssignmentSubmissionDetail(
    instituteId,
    assignment.id,
    submissionSummary?.id ?? null,
    Boolean(submissionSummary?.id)
  )

  const eligibility = getSubmissionEligibility(
    assignment,
    submissionSummary?.status ?? "not_submitted"
  )

  const submitHref = `/learn/assignments/${encodeURIComponent(assignment.id)}/submit?enrollment=${encodeURIComponent(enrollmentId)}`

  if (!submissionSummary) {
    return (
      <Card>
        <CardContent className="space-y-4 py-8">
          <DashboardSectionEmpty
            icon={FileTextIcon}
            tone="primary"
            title="No submission yet"
            description={
              eligibility.canSubmit
                ? `You have not submitted this assignment${enrollmentLabel ? ` for ${enrollmentLabel}` : ""} yet.`
                : (eligibility.reason ??
                  "Online submissions are not available for this assignment.")
            }
          />
          {eligibility.canSubmit ? (
            <div className="flex justify-center">
              <Link href={submitHref} className={buttonVariants({ size: "default" })}>
                <SendIcon className="size-4" aria-hidden="true" />
                <span>Submit Assignment</span>
              </Link>
            </div>
          ) : (
            <div className="mx-auto flex max-w-md items-start gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
              <LockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{eligibility.reason}</span>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  if (detailQuery.isLoading) {
    return (
      <Card>
        <CardContent className="pt-4">
          <DashboardSectionSkeleton rows={3} />
        </CardContent>
      </Card>
    )
  }

  if (detailQuery.isError) {
    const errorMeta = mapAssignmentError(detailQuery.error)
    return (
      <DashboardSectionError
        title="Could not load submission details"
        message={errorMeta.message}
        retryable={errorMeta.retryable}
        onRetry={() => void detailQuery.refetch()}
        isRetrying={detailQuery.isFetching}
      />
    )
  }

  const submission = detailQuery.data
  if (!submission) {
    return null
  }

  const evaluated = isSubmissionEvaluated(submission)
  const isReturned = submission.status === "returned"
  const submittedAtLabel = formatInstituteDateTime(
    submission.submitted_at,
    timeZone
  )
  const evaluatedAtLabel = formatInstituteDateTime(
    submission.evaluated_at,
    timeZone
  )
  const attachmentItems = submission.attachments.map(
    toAcademicFileSummaryFromSubmission
  )
  const scoreLabel = formatMarksScore(
    submission.marks_obtained,
    assignment.max_marks
  )

  return (
    <div className="space-y-4">
      {/* Main submission card matching reference layout */}
      <Card>
        <CardContent className="space-y-5 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-base font-semibold text-foreground">
              Your Submission
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {submission.is_late ? (
                <Badge variant="error" className="px-2.5 py-0.5 text-[11px]">
                  Late Submission
                </Badge>
              ) : null}
              <Badge
                variant={
                  evaluated
                    ? "info"
                    : isReturned
                      ? "warning"
                      : "success"
                }
                className="px-2.5 py-0.5 text-[11px]"
              >
                {eligibility.isLocked
                  ? "Final Submission"
                  : isReturned
                    ? "Resubmission Available"
                    : "Submitted"}
              </Badge>
            </div>
          </div>

          {/* Submission status summary row */}
          <div
            className={cn(
              "flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between",
              evaluated
                ? "border-success/25 bg-success-soft/45"
                : isReturned
                  ? "border-warning/30 bg-warning-soft/45"
                  : "border-border bg-surface-subtle"
            )}
          >
            <div className="flex items-start gap-2.5">
              {evaluated ? (
                <CheckCircle2Icon
                  className="mt-0.5 size-5 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : isReturned ? (
                <AlertTriangleIcon
                  className="mt-0.5 size-5 shrink-0 text-warning-soft-foreground"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2Icon
                  className="mt-0.5 size-5 shrink-0 text-success"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  {evaluated
                    ? `Evaluated — ${scoreLabel}`
                    : isReturned
                      ? "Returned for Resubmission"
                      : "Submitted — Awaiting Evaluation"}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                  {submittedAtLabel ? (
                    <span>Submitted on {submittedAtLabel}</span>
                  ) : null}
                  {submission.submission_type ? (
                    <>
                      <span aria-hidden="true" className="text-border">
                        •
                      </span>
                      <span className="capitalize">
                        {submission.submission_type.replace(/_/g, " ")} submission
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>

            {enrollmentLabel ? (
              <Badge variant="outline" className="w-fit bg-card text-[11px]">
                {enrollmentLabel}
              </Badge>
            ) : null}
          </div>

          {/* Submitted text content */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Submitted Content
            </h3>
            {submission.submission_text ? (
              <div className="rounded-xl border border-border bg-surface-subtle p-3.5 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
                {submission.submission_text}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                No written text was included with this submission.
              </p>
            )}
          </div>

          {/* Submitted attachments */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground tabular-nums">
              Submitted Attachments ({attachmentItems.length})
            </h3>
            {attachmentItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                No files were attached to this submission.
              </p>
            ) : (
              <AssignmentAttachmentList
                attachments={attachmentItems}
                parentType="submission"
                parentId={submission.id}
                getFileState={fileAccess.getFileState}
                onPreview={(file) => setPreviewFile(file)}
                onDownload={(file) => {
                  void fileAccess.downloadFile(
                    {
                      fileId: file.id,
                      parentType: "submission",
                      parentId: submission.id,
                    },
                    file.file_name
                  )
                }}
              />
            )}
          </div>

          {/* Returned feedback banner (explicitly distinct from evaluated grade) */}
          {isReturned ? (
            <div className="space-y-3 rounded-xl border border-warning/35 bg-warning-soft/50 p-4">
              <div className="flex items-start gap-2.5">
                <MessageSquareTextIcon
                  className="mt-0.5 size-4 shrink-0 text-warning-soft-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    Faculty Feedback (Returned)
                  </p>
                  <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
                    {submission.feedback?.trim() ||
                      "Your submission was returned for revisions. Please review the instructions and submit again."}
                  </p>
                </div>
              </div>
              {eligibility.canSubmit ? (
                <Link
                  href={submitHref}
                  className={buttonVariants({
                    variant: "default",
                    size: "sm",
                  })}
                >
                  <RotateCcwIcon className="size-3.5" aria-hidden="true" />
                  <span>Resubmit Assignment</span>
                </Link>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <LockIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{eligibility.reason}</span>
                </p>
              )}
            </div>
          ) : null}

          {/* Locked info notice for non-returned submitted assignments */}
          {!evaluated && !isReturned ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
              <ClockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Your submission is locked while awaiting faculty evaluation.
                You will be able to resubmit only if faculty returns it.
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Evaluation & Feedback Card (strictly only when actually evaluated) */}
      {evaluated ? (
        <Card className="border-success/30 bg-success-soft/40">
          <CardContent className="space-y-2.5 pt-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success text-success-foreground"
                  aria-hidden="true"
                >
                  <AwardIcon className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Evaluation &amp; Feedback
                  </h3>
                  <p className="text-xs font-bold text-foreground tabular-nums">
                    Score: {scoreLabel}
                  </p>
                </div>
              </div>
              {evaluatedAtLabel ? (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Evaluated on {evaluatedAtLabel}
                </p>
              ) : null}
            </div>

            {submission.feedback?.trim() ? (
              <p className="rounded-xl border border-success/20 bg-card/80 p-3 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
                {submission.feedback}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                No written feedback was provided for this evaluation.
              </p>
            )}

            {submission.marks_obtained === 0 ? (
              <p className="text-[11px] text-muted-foreground">
                This assignment has been evaluated and awarded 0 marks.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <FilePreviewModal
        file={previewFile}
        parentType="submission"
        parentId={submission.id}
        instituteId={instituteId}
        getFreshSignedUrl={fileAccess.getFreshSignedUrl}
        downloadFile={fileAccess.downloadFile}
        invalidateFile={fileAccess.invalidateFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  )
}
