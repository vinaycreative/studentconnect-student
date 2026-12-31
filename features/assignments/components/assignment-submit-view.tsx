"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  ClockIcon,
  FileTextIcon,
  InfoIcon,
  Loader2Icon,
  LockIcon,
  SendIcon,
  UploadCloudIcon,
  XIcon,
} from "lucide-react"

import { isRequestCanceledError, normalizeHttpError } from "@/lib/http"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { assertInstituteWritable } from "@/features/institutes/access"
import { useStudentCourses } from "@/features/learn/hooks/use-learn-data"
import { uploadAssignmentSubmissionFile } from "@/features/assignments/api"
import { SubmissionFileUploader } from "@/features/assignments/components/submission-file-uploader"
import {
  useStudentAssignmentDetail,
  useSubmitAssignmentMutation,
} from "@/features/assignments/hooks/use-assignments-data"
import { assignmentSubmitFormSchema } from "@/features/assignments/schema"
import type {
  AssignmentSubmitFormValues,
  UploadedAssignmentFile,
} from "@/features/assignments/types"
import {
  formatDeadlineRelative,
  formatInstituteDateTime,
  getEnrollmentStatusEntry,
  getPrimarySubmissionForEnrollment,
  getSubmissionEligibility,
  isAssignmentPastDue,
  mapAssignmentError,
  mapSubmissionError,
  MAX_ASSIGNMENT_ATTACHMENTS,
  MAX_ASSIGNMENT_TEXT_LENGTH,
  resolveSafeTimeZone,
  validateAssignmentFile,
} from "@/features/assignments/utils"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function AssignmentSubmitView({
  assignmentId,
}: {
  assignmentId: string
}) {
  const { activeInstituteId, isTransitioning, institute, isWritable } =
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
    <AssignmentSubmitContent
      key={`${activeInstituteId}:${assignmentId}`}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
      isWritable={isWritable}
      assignmentId={assignmentId}
      timeZone={resolveSafeTimeZone(institute?.timezone)}
      initialEnrollmentParam={searchParams.get("enrollment")}
    />
  )
}

function AssignmentSubmitContent({
  instituteId,
  isTransitioning,
  isWritable,
  assignmentId,
  timeZone,
  initialEnrollmentParam,
}: {
  instituteId: string
  isTransitioning: boolean
  isWritable: boolean
  assignmentId: string
  timeZone: string
  initialEnrollmentParam: string | null
}) {
  const router = useRouter()
  const {
    context: accessContext,
    activeInstituteId: contextInstituteId,
    isTransitioning: contextIsTransitioning,
    refetch: refetchContext,
  } = useActiveInstituteContext()
  const isValidId = UUID_PATTERN.test(assignmentId)
  const canQuery = Boolean(instituteId) && !isTransitioning && isValidId

  const detailQuery = useStudentAssignmentDetail(
    instituteId,
    assignmentId,
    canQuery
  )
  const coursesQuery = useStudentCourses(instituteId, canQuery)
  const submitMutation = useSubmitAssignmentMutation(instituteId, assignmentId)

  const [selectedEnrollmentId, setSelectedEnrollmentId] = React.useState<
    string | null
  >(
    initialEnrollmentParam && UUID_PATTERN.test(initialEnrollmentParam)
      ? initialEnrollmentParam
      : null
  )
  const [inputMode, setInputMode] = React.useState<"text" | "files">("files")
  const [uploadedItems, setUploadedItems] = React.useState<
    UploadedAssignmentFile[]
  >([])
  const [fileValidationError, setFileValidationError] = React.useState<
    string | null
  >(null)
  const [submitError, setSubmitError] = React.useState<{
    title: string
    message: string
    isLocked: boolean
  } | null>(null)
  const [showConfirmModal, setShowConfirmModal] = React.useState(false)
  const [openedAtMs] = React.useState(() => Date.now())
  const [nowMs, setNowMs] = React.useState(() => Date.now())

  const uploadControllersRef = React.useRef<Map<string, AbortController>>(
    new Map()
  )
  const submitInFlightRef = React.useRef(false)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AssignmentSubmitFormValues>({
    resolver: zodResolver(assignmentSubmitFormSchema),
    defaultValues: { submission_text: "" },
  })

  const watchedText = useWatch({ control, name: "submission_text" }) ?? ""

  // Live ticker so deadline expiration is detected while form stays open
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 10_000)
    return () => window.clearInterval(timer)
  }, [])

  // Abort any in-flight uploads on unmount or institute change
  React.useEffect(() => {
    const controllers = uploadControllersRef.current
    return () => {
      for (const controller of controllers.values()) {
        controller.abort()
      }
      controllers.clear()
    }
  }, [instituteId])

  React.useEffect(() => {
    if (isWritable) return
    for (const controller of uploadControllersRef.current.values()) {
      controller.abort()
    }
    uploadControllersRef.current.clear()
  }, [isWritable])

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

  const assignment = detailQuery.data ?? null

  const enrollmentEntries = assignment?.submission_statuses ?? []
  const effectiveEnrollmentId =
    selectedEnrollmentId &&
    enrollmentEntries.some((entry) => entry.enrollment_id === selectedEnrollmentId)
      ? selectedEnrollmentId
      : (enrollmentEntries[0]?.enrollment_id ?? null)

  const activeStatusEntry =
    assignment && effectiveEnrollmentId
      ? getEnrollmentStatusEntry(assignment, effectiveEnrollmentId)
      : null
  const activeSubmission =
    assignment && effectiveEnrollmentId
      ? getPrimarySubmissionForEnrollment(assignment, effectiveEnrollmentId)
      : null
  const eligibility = assignment
    ? getSubmissionEligibility(assignment, activeStatusEntry?.status)
    : null

  const startFileUpload = React.useCallback(
    async (
      localId: string,
      file: File,
      normalizedName: string,
      mimeType: string,
      targetEnrollmentId: string
    ) => {
      uploadControllersRef.current.get(localId)?.abort()
      const controller = new AbortController()
      uploadControllersRef.current.set(localId, controller)

      setUploadedItems((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? {
                ...item,
                status: "uploading",
                progress: 0,
                errorMessage: null,
              }
            : item
        )
      )

      try {
        assertInstituteWritable(
          accessContext,
          contextInstituteId,
          contextIsTransitioning
        )
        const uploaded = await uploadAssignmentSubmissionFile(
          instituteId,
          assignmentId,
          targetEnrollmentId,
          { file, normalizedName, mimeType },
          {
            signal: controller.signal,
            onProgress: (percent) => {
              setUploadedItems((prev) =>
                prev.map((item) =>
                  item.localId === localId
                    ? { ...item, progress: percent }
                    : item
                )
              )
            },
          }
        )

        if (controller.signal.aborted) {
          return
        }

        setUploadedItems((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  status: "uploaded",
                  progress: 100,
                  fileId: uploaded.id,
                  name: uploaded.name,
                  errorMessage: null,
                }
              : item
          )
        )
      } catch (error) {
        if (isRequestCanceledError(error) || controller.signal.aborted) {
          return
        }
        const mapped = mapSubmissionError(error)
        if (normalizeHttpError(error).code === "SUBSCRIPTION_READ_ONLY") {
          void refetchContext()
        }
        setUploadedItems((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  status: "error",
                  progress: 0,
                  errorMessage: mapped.message,
                }
              : item
          )
        )
        if (mapped.isLocked) {
          setSubmitError({
            title: mapped.title,
            message: mapped.message,
            isLocked: true,
          })
          void detailQuery.refetch()
        }
      } finally {
        if (uploadControllersRef.current.get(localId) === controller) {
          uploadControllersRef.current.delete(localId)
        }
      }
    },
    [accessContext, assignmentId, contextInstituteId, contextIsTransitioning, detailQuery, instituteId, refetchContext]
  )

  const handleFilesSelected = React.useCallback(
    (incoming: FileList | File[]) => {
      if (!isWritable || !effectiveEnrollmentId) {
        return
      }
      setFileValidationError(null)
      setSubmitError(null)

      const files = Array.from(incoming)
      const availableSlots = MAX_ASSIGNMENT_ATTACHMENTS - uploadedItems.length
      if (availableSlots <= 0) {
        setFileValidationError(
          `You can attach at most ${MAX_ASSIGNMENT_ATTACHMENTS} files per submission.`
        )
        return
      }

      const rejectionMessages: string[] = []
      const accepted: Array<{
        localId: string
        file: File
        normalizedName: string
        mimeType: string
      }> = []

      for (const file of files) {
        if (accepted.length >= availableSlots) {
          rejectionMessages.push(
            `Only ${MAX_ASSIGNMENT_ATTACHMENTS} attachments are allowed; extra files were skipped.`
          )
          break
        }
        const check = validateAssignmentFile(file)
        if (!check.valid) {
          rejectionMessages.push(`${file.name}: ${check.reason}`)
          continue
        }
        accepted.push({
          localId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          normalizedName: check.normalizedName,
          mimeType: check.mimeType,
        })
      }

      if (rejectionMessages.length > 0) {
        setFileValidationError(rejectionMessages.join(" "))
      }

      if (accepted.length === 0) {
        return
      }

      setUploadedItems((prev) => [
        ...prev,
        ...accepted.map<UploadedAssignmentFile>((entry) => ({
          localId: entry.localId,
          file: entry.file,
          name: entry.normalizedName,
          mimeType: entry.mimeType,
          sizeBytes: entry.file.size,
          status: "uploading",
          progress: 0,
          fileId: null,
          errorMessage: null,
        })),
      ])

      for (const entry of accepted) {
        void startFileUpload(
          entry.localId,
          entry.file,
          entry.normalizedName,
          entry.mimeType,
          effectiveEnrollmentId
        )
      }
    },
    [effectiveEnrollmentId, isWritable, startFileUpload, uploadedItems.length]
  )

  const handleRetryFile = React.useCallback(
    (localId: string) => {
      if (!isWritable || !effectiveEnrollmentId) {
        return
      }
      const target = uploadedItems.find((item) => item.localId === localId)
      if (!target) {
        return
      }
      void startFileUpload(
        target.localId,
        target.file,
        target.name,
        target.mimeType,
        effectiveEnrollmentId
      )
    },
    [effectiveEnrollmentId, isWritable, startFileUpload, uploadedItems]
  )

  const handleRemoveFile = React.useCallback((localId: string) => {
    uploadControllersRef.current.get(localId)?.abort()
    uploadControllersRef.current.delete(localId)
    setUploadedItems((prev) => prev.filter((item) => item.localId !== localId))
    setFileValidationError(null)
  }, [])

  const handleSwitchEnrollment = (nextEnrollmentId: string) => {
    if (nextEnrollmentId === effectiveEnrollmentId) {
      return
    }
    // Abort and clear enrollment-specific uploaded files so they are never mixed across enrollments
    for (const controller of uploadControllersRef.current.values()) {
      controller.abort()
    }
    uploadControllersRef.current.clear()
    setUploadedItems([])
    setFileValidationError(null)
    setSubmitError(null)
    setSelectedEnrollmentId(nextEnrollmentId)
  }

  const backHref = `/learn/assignments/${encodeURIComponent(assignmentId)}`
  const backLink = (
    <Link
      href={backHref}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Assignment Details</span>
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

  if (detailQuery.isError || !assignment) {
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

  const pastDue = isAssignmentPastDue(assignment.due_at, nowMs)
  const expiredWhileOpen =
    !isAssignmentPastDue(assignment.due_at, openedAtMs) && pastDue
  const deadlineRel = formatDeadlineRelative(assignment.due_at, nowMs)
  const dueDateLabel = formatInstituteDateTime(assignment.due_at, timeZone)
  const uploadedReady = uploadedItems.filter(
    (item) => item.status === "uploaded" && item.fileId
  )
  const uploadingCount = uploadedItems.filter(
    (item) => item.status === "uploading"
  ).length
  const failedCount = uploadedItems.filter(
    (item) => item.status === "error"
  ).length
  const trimmedText = watchedText.trim()
  const hasContent = trimmedText.length > 0 || uploadedReady.length > 0

  const onRequestConfirm = handleSubmit(() => {
    setSubmitError(null)
    if (uploadingCount > 0) {
      setSubmitError({
        title: "Uploads in progress",
        message: "Please wait for all files to finish uploading before submitting.",
        isLocked: false,
      })
      return
    }
    if (failedCount > 0) {
      setSubmitError({
        title: "Failed uploads present",
        message: "Retry or remove failed file uploads before submitting.",
        isLocked: false,
      })
      return
    }
    if (!hasContent) {
      setSubmitError({
        title: "Submission is empty",
        message: "Enter written text or attach at least one uploaded file.",
        isLocked: false,
      })
      return
    }
    setShowConfirmModal(true)
  })

  const executeFinalSubmit = async () => {
    if (
      !effectiveEnrollmentId ||
      submitInFlightRef.current ||
      submitMutation.isPending
    ) {
      return
    }

    submitInFlightRef.current = true
    setSubmitError(null)

    try {
      const result = await submitMutation.mutateAsync({
        enrollment_id: effectiveEnrollmentId,
        submission_text: trimmedText.length > 0 ? trimmedText : null,
        attachments: uploadedReady.map((item) => ({
          file_id: item.fileId!,
          name: item.name,
        })),
      })

      setShowConfirmModal(false)
      toast.success(
        result.late
          ? "Assignment submitted (marked as late)."
          : "Assignment submitted successfully."
      )
      router.replace(
        `/learn/assignments/${encodeURIComponent(assignmentId)}?tab=submission&enrollment=${encodeURIComponent(effectiveEnrollmentId)}`
      )
    } catch (error) {
      setShowConfirmModal(false)
      const mapped = mapSubmissionError(error)
      if (normalizeHttpError(error).code === "SUBSCRIPTION_READ_ONLY") {
        void refetchContext()
      }
      setSubmitError({
        title: mapped.title,
        message: mapped.message,
        isLocked: mapped.isLocked,
      })
      toast.error(mapped.title)
      if (mapped.isLocked) {
        void detailQuery.refetch()
      }
    } finally {
      submitInFlightRef.current = false
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop breadcrumb matching reference */}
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
        <Link
          href={backHref}
          className="max-w-xs truncate hover:text-foreground"
        >
          {assignment.title}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">Submit</span>
      </nav>

      {/* Header with inline back arrow matching reference */}
      <div className="flex items-start gap-2.5">
        <Link
          href={backHref}
          aria-label="Back to Assignment Details"
          className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4.5" aria-hidden="true" />
        </Link>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {eligibility?.isResubmission
                ? "Resubmit Assignment"
                : "Submit Assignment"}
            </h1>
            {pastDue && eligibility?.canSubmit ? (
              <Badge variant="error" className="px-2.5 py-0.5 text-[11px]">
                Past Due — Marked Late
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {assignment.title}
            {dueDateLabel ? (
              <span className="tabular-nums"> · Due {dueDateLabel}</span>
            ) : null}
            {deadlineRel && eligibility?.canSubmit ? (
              <span
                className={cn(
                  "ml-2 font-medium tabular-nums",
                  deadlineRel.isOverdue
                    ? "text-error"
                    : deadlineRel.isUrgent
                      ? "text-warning-soft-foreground"
                      : "text-muted-foreground"
                )}
              >
                ({deadlineRel.label})
              </span>
            ) : null}
          </p>
        </div>
      </div>

      {/* Multi-enrollment selector */}
      {enrollmentEntries.length > 1 ? (
        <Card>
          <CardContent className="space-y-2 pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Select the enrollment you are submitting for:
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
                    disabled={submitMutation.isPending}
                    onClick={() => handleSwitchEnrollment(entry.enrollment_id)}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                      selected
                        ? "border-primary bg-primary-soft text-primary-soft-foreground"
                        : "border-border bg-card text-foreground hover:bg-muted"
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Subscription read-only state */}
      {!isWritable ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-warning-soft text-warning-soft-foreground">
              <LockIcon className="size-5" aria-hidden="true" />
            </div>
            <div className="max-w-md space-y-1">
              <h2 className="text-base font-semibold text-foreground">Assignment submission unavailable</h2>
              <p className="text-sm text-muted-foreground">
                Your institute currently has read-only access. Assignment submissions and file uploads are unavailable.
              </p>
            </div>
            <Link
              href={backHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View Assignment
            </Link>
          </CardContent>
        </Card>
      ) : !eligibility?.canSubmit ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <LockIcon className="size-5" aria-hidden="true" />
            </div>
            <div className="max-w-md space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                {eligibility?.title ?? "Submission unavailable"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {eligibility?.reason ??
                  "This assignment is not currently accepting online submissions."}
              </p>
            </div>
            <Link
              href={`${backHref}?tab=submission${effectiveEnrollmentId ? `&enrollment=${encodeURIComponent(effectiveEnrollmentId)}` : ""}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View Assignment &amp; Submission
            </Link>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={onRequestConfirm} className="space-y-4">
          {/* Deadline expiration live alert */}
          {expiredWhileOpen ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-error/35 bg-error-soft/55 p-3.5 text-xs text-error-soft-foreground"
            >
              <ClockIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>The deadline passed while this page was open.</strong>{" "}
                Your entered content and uploaded files are preserved. Because
                the assignment is still published, submitting now will be
                recorded as a <strong>late submission</strong>.
              </span>
            </div>
          ) : pastDue ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-error/30 bg-error-soft/50 p-3.5 text-xs text-error-soft-foreground">
              <AlertTriangleIcon
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                The submission deadline has passed. Submitting now is permitted
                while the assignment remains published, and your work will be
                flagged as <strong>late</strong>.
              </span>
            </div>
          ) : null}

          {/* Returned feedback banner when resubmitting */}
          {eligibility.isResubmission && activeSubmission?.feedback ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-warning/35 bg-warning-soft/45 p-3.5 text-xs">
              <InfoIcon
                className="mt-0.5 size-4 shrink-0 text-warning-soft-foreground"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  Previous faculty feedback (returned)
                </p>
                <p className="text-foreground/90 whitespace-pre-wrap break-words">
                  {activeSubmission.feedback}
                </p>
              </div>
            </div>
          ) : null}

          {/* Main submission card matching reference */}
          <Card>
            <CardContent className="space-y-5 pt-4">
              <h2 className="text-base font-semibold text-foreground">
                Your Submission
              </h2>

              {/* Input mode toggle buttons matching reference */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setInputMode("text")}
                  className={cn(
                    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    inputMode === "text"
                      ? "border-primary bg-primary-soft text-primary-soft-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <FileTextIcon className="size-4" aria-hidden="true" />
                  <span>Text Submission</span>
                  {trimmedText.length > 0 ? (
                    <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                      Added
                    </Badge>
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("files")}
                  className={cn(
                    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    inputMode === "files"
                      ? "border-primary bg-primary-soft text-primary-soft-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <UploadCloudIcon className="size-4" aria-hidden="true" />
                  <span>File Upload</span>
                  {uploadedReady.length > 0 ? (
                    <Badge variant="success" className="px-1.5 py-0 text-[10px] tabular-nums">
                      {uploadedReady.length}
                    </Badge>
                  ) : null}
                </button>
              </div>

              {/* Text panel (kept mounted so content persists across tab switches) */}
              <div className={inputMode === "text" ? "space-y-2" : "hidden"}>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="assignment-submission-text"
                    className="text-sm font-semibold text-foreground"
                  >
                    Written Answer
                  </label>
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      watchedText.length > MAX_ASSIGNMENT_TEXT_LENGTH
                        ? "font-semibold text-error"
                        : "text-muted-foreground"
                    )}
                  >
                    {watchedText.length.toLocaleString()} /{" "}
                    {MAX_ASSIGNMENT_TEXT_LENGTH.toLocaleString()}
                  </span>
                </div>
                <textarea
                  id="assignment-submission-text"
                  rows={8}
                  maxLength={MAX_ASSIGNMENT_TEXT_LENGTH}
                  disabled={submitMutation.isPending}
                  placeholder="Write your assignment answer, notes, or explanation here..."
                  {...register("submission_text")}
                  className="w-full resize-y rounded-xl border border-input bg-card p-3.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                />
                {errors.submission_text ? (
                  <p className="text-xs text-error">
                    {errors.submission_text.message}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    You can submit text, files, or both together in one
                    submission.
                  </p>
                )}
              </div>

              {/* File upload panel (kept mounted so uploads continue across tab switches) */}
              <div className={inputMode === "files" ? "block" : "hidden"}>
                <SubmissionFileUploader
                  items={uploadedItems}
                  disabled={submitMutation.isPending}
                  validationError={fileValidationError}
                  onFilesSelected={handleFilesSelected}
                  onRetryFile={handleRetryFile}
                  onRemoveFile={handleRemoveFile}
                />
              </div>

              {/* Honest notice regarding server-side drafts */}
              <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-xs text-muted-foreground">
                <InfoIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Draft saving is not supported by the backend. Your work is
                  finalized and locked once submitted (unless returned by
                  faculty).
                </span>
              </div>

              {/* Recoverable or locked submit error */}
              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-soft/50 px-3.5 py-2.5 text-xs text-error-soft-foreground"
                >
                  <AlertCircleIcon
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">{submitError.title}</p>
                    <p className="mt-0.5">{submitError.message}</p>
                  </div>
                </div>
              ) : null}

              {/* Action bar */}
              <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href={backHref}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" }),
                    "w-full sm:w-auto"
                  )}
                >
                  Cancel
                </Link>
                <Button
                  type="submit"
                  size="default"
                  disabled={
                    submitMutation.isPending ||
                    uploadingCount > 0 ||
                    failedCount > 0 ||
                    !hasContent
                  }
                  className="w-full sm:w-auto"
                >
                  {submitMutation.isPending ? (
                    <Loader2Icon
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <SendIcon className="size-4" aria-hidden="true" />
                  )}
                  <span>
                    {uploadingCount > 0
                      ? `Uploading ${uploadingCount} file${uploadingCount === 1 ? "" : "s"}...`
                      : eligibility.isResubmission
                        ? "Resubmit Assignment"
                        : "Submit Assignment"}
                  </span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* Confirmation Dialog before irreversible finalization */}
      {showConfirmModal ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-submit-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !submitMutation.isPending) {
              setShowConfirmModal(false)
            }
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-t-2xl border border-border bg-card shadow-lg sm:rounded-2xl dark:shadow-none">
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h2
                  id="confirm-submit-title"
                  className="text-base font-semibold text-foreground"
                >
                  Confirm Final Submission
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Review your work before locking it for evaluation.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={submitMutation.isPending}
                aria-label="Close confirmation dialog"
                onClick={() => setShowConfirmModal(false)}
              >
                <XIcon className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="space-y-3 px-5 py-4 text-sm">
              <div className="space-y-1.5 rounded-xl border border-border bg-surface-subtle p-3 text-xs">
                <p className="font-semibold text-foreground">
                  {assignment.title}
                </p>
                {effectiveEnrollmentId &&
                enrollmentLabelById.get(effectiveEnrollmentId) ? (
                  <p className="text-muted-foreground">
                    Enrollment:{" "}
                    <span className="font-medium text-foreground">
                      {enrollmentLabelById.get(effectiveEnrollmentId)}
                    </span>
                  </p>
                ) : null}
                <p className="text-muted-foreground tabular-nums">
                  Written text:{" "}
                  <span className="font-medium text-foreground">
                    {trimmedText.length > 0
                      ? `${trimmedText.length.toLocaleString()} characters`
                      : "None"}
                  </span>
                </p>
                <p className="text-muted-foreground tabular-nums">
                  Attachments:{" "}
                  <span className="font-medium text-foreground">
                    {uploadedReady.length}{" "}
                    {uploadedReady.length === 1 ? "file" : "files"}
                  </span>
                </p>
                {uploadedReady.length > 0 ? (
                  <ul className="mt-1 space-y-0.5 pl-4 text-muted-foreground list-disc">
                    {uploadedReady.slice(0, 5).map((file) => (
                      <li key={file.localId} className="truncate">
                        {file.name}
                      </li>
                    ))}
                    {uploadedReady.length > 5 ? (
                      <li>+{uploadedReady.length - 5} more</li>
                    ) : null}
                  </ul>
                ) : null}
              </div>

              {pastDue ? (
                <div className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-soft/50 px-3 py-2 text-xs text-error-soft-foreground">
                  <AlertTriangleIcon
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Because the deadline has passed, this submission will be
                    recorded as <strong>late</strong>.
                  </span>
                </div>
              ) : null}

              <p className="text-xs leading-relaxed text-muted-foreground">
                Once submitted, your submission is locked for faculty review and
                cannot be edited unless faculty returns it for resubmission.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-border px-5 py-3.5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitMutation.isPending}
                onClick={() => setShowConfirmModal(false)}
              >
                Review Again
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submitMutation.isPending}
                onClick={() => void executeFinalSubmit()}
              >
                {submitMutation.isPending ? (
                  <Loader2Icon
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <SendIcon className="size-3.5" aria-hidden="true" />
                )}
                <span>
                  {submitMutation.isPending
                    ? "Submitting..."
                    : "Confirm & Submit"}
                </span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
