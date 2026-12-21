"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  AwardIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  InfoIcon,
  LockIcon,
  PaperclipIcon,
  RotateCcwIcon,
  SendIcon,
  UserRoundIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { useStudentCourses } from "@/features/learn/hooks/use-learn-data"
import { AssignmentAttachmentList } from "@/features/assignments/components/assignment-attachment-list"
import { FilePreviewModal } from "@/features/materials/components/file-preview-modal"
import { useAcademicFileAccess } from "@/features/materials/hooks/use-materials-data"
import type { AcademicFileSummary } from "@/features/materials/types"
import {
  AssignmentModeBadge,
  AssignmentStatusBadge,
} from "@/features/assignments/components/assignment-status-badge"
import { SubmissionHistoryPanel } from "@/features/assignments/components/submission-history-panel"
import { useStudentAssignmentDetail } from "@/features/assignments/hooks/use-assignments-data"
import {
  formatDeadlineRelative,
  formatInstituteDate,
  formatInstituteDateTime,
  formatMarksScore,
  getEnrollmentStatusEntry,
  getFacultySummary,
  getPrimarySubmissionForEnrollment,
  getSubmissionEligibility,
  getSubmissionModeMeta,
  isAssignmentPastDue,
  isSubmissionEvaluated,
  mapAssignmentError,
  MAX_ASSIGNMENT_ATTACHMENTS,
  MAX_ASSIGNMENT_TEXT_LENGTH,
  resolveSafeTimeZone,
  SUPPORTED_FORMATS_LABEL,
  toAcademicFileSummaryFromAssignment,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function AssignmentDetailView({
  assignmentId,
}: {
  assignmentId: string
}) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const searchParams = useSearchParams()

  if (!activeInstituteId) {
    return (
      <Card>
        <CardContent className="pt-4">
          <DashboardSectionSkeleton rows={4} />
        </CardContent>
      </Card>
    )
  }

  return (
    <AssignmentDetailContent
      key={`${activeInstituteId}:${assignmentId}`}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      assignmentId={assignmentId}
      timeZone={resolveSafeTimeZone(institute?.timezone)}
      initialTabParam={searchParams.get("tab")}
      initialEnrollmentParam={searchParams.get("enrollment")}
    />
  )
}

function AssignmentDetailContent({
  instituteId,
  isTransitioning,
  assignmentId,
  timeZone,
  initialTabParam,
  initialEnrollmentParam,
}: {
  instituteId: string
  isTransitioning: boolean
  assignmentId: string
  timeZone: string
  initialTabParam: string | null
  initialEnrollmentParam: string | null
}) {
  const isValidId = UUID_PATTERN.test(assignmentId)
  const canQuery = Boolean(instituteId) && !isTransitioning && isValidId

  const detailQuery = useStudentAssignmentDetail(
    instituteId,
    assignmentId,
    canQuery
  )
  const coursesQuery = useStudentCourses(instituteId, canQuery)
  const fileAccess = useAcademicFileAccess(instituteId)

  const [activeTab, setActiveTab] = React.useState<"details" | "submission">(
    initialTabParam === "submission" ? "submission" : "details"
  )
  const [selectedEnrollmentId, setSelectedEnrollmentId] = React.useState<
    string | null
  >(
    initialEnrollmentParam && UUID_PATTERN.test(initialEnrollmentParam)
      ? initialEnrollmentParam
      : null
  )
  const [previewFile, setPreviewFile] =
    React.useState<AcademicFileSummary | null>(null)
  const [nowMs, setNowMs] = React.useState(() => Date.now())

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const enrollmentLabelById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const enrollment of coursesQuery.data ?? []) {
      const courseName = enrollment.course?.name ?? "Course"
      const batchName = enrollment.batches[0]?.batch?.name
      map.set(
        enrollment.enrollment_id,
        batchName ? `${courseName} · ${batchName}` : courseName
      )
    }
    return map
  }, [coursesQuery.data])

  const backLink = (
    <Link
      href="/learn/assignments"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Assignments</span>
    </Link>
  )

  if (!isValidId) {
    return (
      <div className="space-y-4">
        {backLink}
        <DashboardSectionError
          title="Invalid assignment link"
          message="The requested assignment identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        {backLink}
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (detailQuery.isError || !detailQuery.data) {
    const errorMeta = mapAssignmentError(detailQuery.error)
    return (
      <div className="space-y-4">
        {backLink}
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void detailQuery.refetch()}
          isRetrying={detailQuery.isFetching}
        />
      </div>
    )
  }

  const assignment = detailQuery.data
  const enrollmentEntries = assignment.submission_statuses
  const effectiveEnrollmentId =
    selectedEnrollmentId &&
    enrollmentEntries.some((entry) => entry.enrollment_id === selectedEnrollmentId)
      ? selectedEnrollmentId
      : (enrollmentEntries[0]?.enrollment_id ?? null)

  const activeStatusEntry = effectiveEnrollmentId
    ? getEnrollmentStatusEntry(assignment, effectiveEnrollmentId)
    : null
  const activeSubmission = effectiveEnrollmentId
    ? getPrimarySubmissionForEnrollment(assignment, effectiveEnrollmentId)
    : null
  const activeEnrollmentLabel = effectiveEnrollmentId
    ? (enrollmentLabelById.get(effectiveEnrollmentId) ?? null)
    : null

  const isClosed = assignment.status !== "published"
  const pastDue = isAssignmentPastDue(assignment.due_at, nowMs)
  const effectiveStatus = activeStatusEntry?.status ?? assignment.submission_status
  const isOverdue =
    pastDue &&
    (effectiveStatus === "not_submitted" || effectiveStatus === "returned")
  const deadlineRel = formatDeadlineRelative(assignment.due_at, nowMs)
  const dueDateLabel = formatInstituteDateTime(assignment.due_at, timeZone)
  const publishedLabel = formatInstituteDate(assignment.published_at, timeZone, {
    includeYear: true,
  })
  const facultyName = getFacultySummary(assignment)
  const modeMeta = getSubmissionModeMeta(assignment.submission_mode)
  const eligibility = getSubmissionEligibility(assignment, effectiveStatus)
  const evaluated = activeSubmission
    ? isSubmissionEvaluated(activeSubmission)
    : false
  const attachmentItems = assignment.attachments.map(
    toAcademicFileSummaryFromAssignment
  )
  const submitHref = effectiveEnrollmentId
    ? `/learn/assignments/${encodeURIComponent(assignment.id)}/submit?enrollment=${encodeURIComponent(effectiveEnrollmentId)}`
    : `/learn/assignments/${encodeURIComponent(assignment.id)}/submit`

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Breadcrumb (desktop) + compact back header (mobile) */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/learn" className="hover:text-foreground">
          Learn
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/learn/assignments" className="hover:text-foreground">
          Assignments
        </Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-xs truncate font-medium text-foreground">
          {activeTab === "submission" ? assignment.title : "Assignment Details"}
        </span>
      </nav>

      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Link
          href="/learn/assignments"
          className="inline-flex min-h-9 items-center gap-2 rounded-lg text-base font-semibold text-foreground transition-colors hover:text-primary"
        >
          <ArrowLeftIcon className="size-4.5" aria-hidden="true" />
          <span>Assignment Details</span>
        </Link>
      </div>

      {/* Header card matching UI reference */}
      <Card>
        <CardContent className="space-y-4 pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <Link
                href="/learn/assignments"
                aria-label="Back to Assignments"
                className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
              >
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
              </Link>
              <div className="min-w-0 space-y-2">
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {assignment.title}
                </h1>
                <div className="flex flex-wrap items-center gap-1.5">
                  {assignment.courses.map((course) => (
                    <Link
                      key={course.id}
                      href={`/learn/courses/${encodeURIComponent(course.id)}`}
                      className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-primary/35 hover:text-primary"
                    >
                      {course.name}
                    </Link>
                  ))}
                  {assignment.subject ? (
                    <Link
                      href={`/learn/assignments?subject=${encodeURIComponent(assignment.subject.id)}`}
                      className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-soft-foreground transition-colors hover:opacity-90"
                    >
                      {assignment.subject.name}
                    </Link>
                  ) : null}
                  <AssignmentModeBadge mode={assignment.submission_mode} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
              {activeStatusEntry?.is_late ? (
                <Badge variant="error" className="px-2.5 py-1 text-[11px]">
                  Late
                </Badge>
              ) : null}
              <AssignmentStatusBadge
                status={effectiveStatus}
                isOverdue={isOverdue}
                isClosed={isClosed}
              />
            </div>
          </div>

          {/* 4-stat metadata strip matching reference */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-subtle p-3.5 lg:grid-cols-4">
            <div className="flex items-start gap-2.5">
              <AwardIcon
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Max Marks
                </p>
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  {assignment.max_marks !== null
                    ? assignment.max_marks
                    : "Ungraded"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <ClockIcon
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  isOverdue ? "text-error" : "text-muted-foreground"
                )}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Due Date
                </p>
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  {dueDateLabel ?? "No deadline"}
                </p>
                {deadlineRel &&
                (effectiveStatus === "not_submitted" ||
                  effectiveStatus === "returned") ? (
                  <p
                    className={cn(
                      "text-[11px] font-medium tabular-nums",
                      deadlineRel.isOverdue
                        ? "text-error"
                        : deadlineRel.isUrgent
                          ? "text-warning-soft-foreground"
                          : "text-muted-foreground"
                    )}
                  >
                    {deadlineRel.label}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              {activeSubmission ? (
                <CheckCircle2Icon
                  className="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <CalendarIcon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {activeSubmission ? "Submitted" : "Published"}
                </p>
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  {activeSubmission
                    ? (formatInstituteDateTime(
                        activeSubmission.submitted_at,
                        timeZone
                      ) ?? "—")
                    : (publishedLabel ?? "—")}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              {evaluated && activeSubmission ? (
                <AwardIcon
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <UserRoundIcon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {evaluated ? "Score" : "Faculty"}
                </p>
                <p className="truncate text-sm font-semibold text-foreground tabular-nums">
                  {evaluated && activeSubmission
                    ? formatMarksScore(
                        activeSubmission.marks_obtained,
                        assignment.max_marks
                      )
                    : (facultyName ?? "Institute Faculty")}
                </p>
              </div>
            </div>
          </div>

          {/* Multi-enrollment selector when student is enrolled in >1 target */}
          {enrollmentEntries.length > 1 ? (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-medium text-muted-foreground">
                This assignment applies to multiple enrollments. Select one to
                view status or submit:
              </p>
              <div className="flex flex-wrap gap-2">
                {enrollmentEntries.map((entry, idx) => {
                  const selected = entry.enrollment_id === effectiveEnrollmentId
                  const label =
                    enrollmentLabelById.get(entry.enrollment_id) ??
                    `Enrollment ${idx + 1}`
                  return (
                    <button
                      key={entry.enrollment_id}
                      type="button"
                      onClick={() => setSelectedEnrollmentId(entry.enrollment_id)}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                        selected
                          ? "border-primary bg-primary-soft text-primary-soft-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted"
                      )}
                    >
                      <span className="max-w-[200px] truncate">{label}</span>
                      <AssignmentStatusBadge
                        status={entry.status}
                        isOverdue={
                          pastDue &&
                          (entry.status === "not_submitted" ||
                            entry.status === "returned")
                        }
                        isClosed={isClosed}
                        className="px-1.5 py-0 text-[10px]"
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {/* Underline tabs: Details | Your Submission */}
          <div
            role="tablist"
            aria-label="Assignment detail sections"
            className="-mx-4 flex items-center gap-4 border-t border-border px-4 pt-1 sm:mx-0 sm:px-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "details"}
              onClick={() => setActiveTab("details")}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 border-b-2 px-1 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset",
                activeTab === "details"
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              Details
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "submission"}
              onClick={() => setActiveTab("submission")}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 border-b-2 px-1 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset",
                activeTab === "submission"
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <span>Your Submission</span>
              {activeSubmission ? (
                <Badge
                  variant={
                    evaluated
                      ? "info"
                      : activeSubmission.status === "returned"
                        ? "warning"
                        : "success"
                  }
                  className="px-1.5 py-0 text-[10px]"
                >
                  {evaluated
                    ? "Graded"
                    : activeSubmission.status === "returned"
                      ? "Action needed"
                      : "Done"}
                </Badge>
              ) : null}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Tab Content */}
      {activeTab === "details" ? (
        <div className="space-y-4">
          {/* Deadline / Eligibility notice */}
          {!eligibility.canSubmit && eligibility.reason ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle p-4 text-sm">
              <LockIcon
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  {eligibility.title}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {eligibility.reason}
                </p>
              </div>
            </div>
          ) : isOverdue ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-error/30 bg-error-soft/50 p-4 text-sm"
            >
              <AlertTriangleIcon
                className="mt-0.5 size-4 shrink-0 text-error"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  Submission deadline has passed
                </p>
                <p className="text-xs leading-relaxed text-error-soft-foreground">
                  This assignment is still published and currently accepts
                  online submissions. Submitting now will be flagged as a{" "}
                  <strong>late submission</strong>.
                </p>
              </div>
            </div>
          ) : eligibility.isResubmission ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-warning/35 bg-warning-soft/50 p-4 text-sm">
              <InfoIcon
                className="mt-0.5 size-4 shrink-0 text-warning-soft-foreground"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  Returned for resubmission
                </p>
                <p className="text-xs leading-relaxed text-warning-soft-foreground">
                  View faculty feedback in the{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("submission")}
                    className="font-semibold underline underline-offset-2"
                  >
                    Your Submission
                  </button>{" "}
                  tab, then upload or update your revised work.
                </p>
              </div>
            </div>
          ) : null}

          {/* Description & Instructions */}
          <Card>
            <CardContent className="space-y-3 pt-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <FileTextIcon
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <span>Description &amp; Instructions</span>
              </h2>
              {assignment.description?.trim() ? (
                <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
                  {assignment.description}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No additional description or instructions were provided for
                  this assignment.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Submission Requirements */}
          <Card>
            <CardContent className="space-y-3 pt-4">
              <h2 className="text-base font-semibold text-foreground">
                Submission Requirements
              </h2>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface-subtle p-3">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Submission Mode
                  </dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {modeMeta.label}
                  </dd>
                  <dd className="mt-0.5 text-xs text-muted-foreground">
                    {modeMeta.description}
                  </dd>
                </div>

                {assignment.submission_mode !== "offline" ? (
                  <div className="rounded-xl border border-border bg-surface-subtle p-3">
                    <dt className="text-xs font-medium text-muted-foreground">
                      Online Limits
                    </dt>
                    <dd className="mt-1 text-xs leading-relaxed text-foreground">
                      Text up to{" "}
                      <strong className="tabular-nums">
                        {MAX_ASSIGNMENT_TEXT_LENGTH.toLocaleString()}
                      </strong>{" "}
                      characters • Up to{" "}
                      <strong className="tabular-nums">
                        {MAX_ASSIGNMENT_ATTACHMENTS}
                      </strong>{" "}
                      files • Max <strong>20 MiB</strong> per file
                    </dd>
                    <dd className="mt-1 text-[11px] text-muted-foreground">
                      Supported: {SUPPORTED_FORMATS_LABEL}
                    </dd>
                  </div>
                ) : null}
              </dl>
              {publishedLabel ? (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Published {publishedLabel}
                  {facultyName ? ` · Assigned by ${facultyName}` : ""}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Assignment Attachments */}
          <Card>
            <CardContent className="space-y-3 pt-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground tabular-nums">
                <PaperclipIcon
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <span>Attachments ({attachmentItems.length})</span>
              </h2>
              {attachmentItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No reference files are attached to this assignment.
                </p>
              ) : (
                <AssignmentAttachmentList
                  attachments={attachmentItems}
                  parentType="assignment"
                  parentId={assignment.id}
                  getFileState={fileAccess.getFileState}
                  onPreview={(file) => setPreviewFile(file)}
                  onDownload={(file) => {
                    void fileAccess.downloadFile(
                      {
                        fileId: file.id,
                        parentType: "assignment",
                        parentId: assignment.id,
                      },
                      file.file_name
                    )
                  }}
                />
              )}
            </CardContent>
          </Card>

          {/* Primary CTA on mobile (and bottom convenience on desktop) */}
          {effectiveEnrollmentId && eligibility.canSubmit ? (
            <div className="pt-1">
              <Link
                href={submitHref}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full sm:w-auto"
                )}
              >
                {eligibility.isResubmission ? (
                  <RotateCcwIcon className="size-4" aria-hidden="true" />
                ) : (
                  <SendIcon className="size-4" aria-hidden="true" />
                )}
                <span>
                  {eligibility.isResubmission
                    ? "Resubmit Assignment"
                    : "Submit Assignment"}
                </span>
              </Link>
            </div>
          ) : null}
        </div>
      ) : effectiveEnrollmentId ? (
        <SubmissionHistoryPanel
          instituteId={instituteId}
          assignment={assignment}
          enrollmentId={effectiveEnrollmentId}
          enrollmentLabel={
            enrollmentEntries.length > 1 ? activeEnrollmentLabel : null
          }
          submissionSummary={activeSubmission}
          timeZone={timeZone}
        />
      ) : null}

      <FilePreviewModal
        file={previewFile}
        parentType="assignment"
        parentId={assignment.id}
        instituteId={instituteId}
        getFreshSignedUrl={fileAccess.getFreshSignedUrl}
        downloadFile={fileAccess.downloadFile}
        invalidateFile={fileAccess.invalidateFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  )
}
