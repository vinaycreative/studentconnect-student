"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  AwardIcon,
  BookOpenIcon,
  CalendarCheck2Icon,
  CalendarIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  HourglassIcon,
  InfoIcon,
  LayersIcon,
  ListChecksIcon,
  MessageSquareTextIcon,
  MinusCircleIcon,
  PlayIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { ExamStartDialog } from "@/features/exams/components/exam-start-dialog"
import {
  ExamAvailabilityBadge,
  ExamParticipationBadge,
  ExamTypeBadge,
} from "@/features/exams/components/exam-status-badge"
import { useStudentExamDetail } from "@/features/exams/hooks/use-exams-data"
import type { StudentExam, StudentExamPaper } from "@/features/exams/types"
import {
  formatAttemptLimitLabel,
  formatCountdownParts,
  formatDurationLabel,
  formatExamCategoryLabel,
  formatExamScheduleDate,
  formatExamTimeRange,
  formatInstituteDate,
  formatInstituteDateTime,
  formatMarksNumber,
  getAttemptStatusMeta,
  getCompetitiveAttemptIntegrationPoint,
  getExamAvailabilityMeta,
  getExamDurationMinutes,
  mapExamError,
  resolveSafeTimeZone,
} from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function ExamDetailView({ examId }: { examId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const isValidExamId = UUID_PATTERN.test(examId)

  if (!activeInstituteId) {
    return (
      <div className="space-y-4">
        <DashboardSectionSkeleton rows={5} />
      </div>
    )
  }

  return (
    <ExamDetailContent
      key={`${activeInstituteId}:${examId}`}
      instituteId={activeInstituteId}
      examId={examId}
      isValidExamId={isValidExamId}
      isTransitioning={isTransitioning}
      timeZone={resolveSafeTimeZone(institute?.timezone)}
    />
  )
}

function ExamDetailContent({
  instituteId,
  examId,
  isValidExamId,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  examId: string
  isValidExamId: boolean
  isTransitioning: boolean
  timeZone: string
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning && isValidExamId
  const detailQuery = useStudentExamDetail(instituteId, examId, canQuery)
  const exam = detailQuery.data

  const [nowMs, setNowMs] = React.useState(() => Date.now())
  const [startDialogOpen, setStartDialogOpen] = React.useState(false)
  const refetchedTargetRef = React.useRef<string | null>(null)

  const countdownTarget = React.useMemo(() => {
    if (!exam || exam.examination_type !== "online_competitive") {
      return null
    }
    if (exam.availability_status === "upcoming" && exam.scheduled_start_at) {
      return exam.scheduled_start_at
    }
    if (
      (exam.availability_status === "available" ||
        exam.availability_status === "in_progress") &&
      exam.scheduled_end_at
    ) {
      return exam.scheduled_end_at
    }
    return null
  }, [exam])

  React.useEffect(() => {
    if (!countdownTarget) {
      return
    }
    const targetMs = Date.parse(countdownTarget)
    if (Number.isNaN(targetMs)) {
      return
    }

    const tick = () => {
      const current = Date.now()
      setNowMs(current)
      // Re-validate availability from the authoritative backend once boundary passes
      if (
        current >= targetMs &&
        refetchedTargetRef.current !== countdownTarget
      ) {
        refetchedTargetRef.current = countdownTarget
        void detailQuery.refetch()
      }
    }

    const remainingMs = targetMs - Date.now()
    const intervalMs = remainingMs < 3_600_000 ? 1_000 : 15_000
    const timer = window.setInterval(tick, intervalMs)
    return () => window.clearInterval(timer)
  }, [countdownTarget, detailQuery])

  if (!isValidExamId) {
    return (
      <div className="space-y-4">
        <BackToExamsLink />
        <DashboardSectionError
          title="Invalid examination link"
          message="The requested examination identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading examination details">
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
        <div className="space-y-2">
          <div className="h-7 w-72 animate-pulse rounded bg-muted" />
          <div className="flex gap-2">
            <div className="h-6 w-24 animate-pulse rounded-md bg-muted" />
            <div className="h-6 w-32 animate-pulse rounded-md bg-muted" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardContent className="pt-5">
              <DashboardSectionSkeleton rows={5} />
            </CardContent>
          </Card>
          <Card className="lg:col-span-4">
            <CardContent className="pt-5">
              <DashboardSectionSkeleton rows={3} />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const errorMeta = detailQuery.isError ? mapExamError(detailQuery.error) : null
  if (errorMeta || !exam) {
    return (
      <div className="space-y-4">
        <BackToExamsLink />
        <DashboardSectionError
          title={errorMeta?.title ?? "Examination unavailable"}
          message={
            errorMeta?.message ??
            "This examination could not be loaded right now."
          }
          retryable={errorMeta?.retryable ?? true}
          onRetry={() => void detailQuery.refetch()}
          isRetrying={detailQuery.isFetching}
        />
      </div>
    )
  }

  const isOnline = exam.examination_type === "online_competitive"
  const dateLabel = formatExamScheduleDate(exam, timeZone)
  const timeRangeLabel = formatExamTimeRange(
    exam.scheduled_start_at,
    exam.scheduled_end_at,
    timeZone
  )
  const durationLabel = formatDurationLabel(getExamDurationMinutes(exam))
  const totalMarksLabel =
    exam.maximum_marks > 0 ? formatMarksNumber(exam.maximum_marks) : "—"

  const instructionLines = collectInstructionLines(exam)
  const attendanceByPaperId = buildPaperAttendanceMap(exam)
  const countdown = countdownTarget
    ? formatCountdownParts(countdownTarget, nowMs)
    : null
  const integrationPoint = isOnline
    ? getCompetitiveAttemptIntegrationPoint(exam)
    : null

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop breadcrumb matching reference screenshot */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams" className="hover:text-foreground">
          Examinations
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-foreground">{exam.name}</span>
      </nav>

      {/* Mobile compact header matching phone mockup */}
      <div className="flex items-center gap-2 lg:hidden">
        <Link
          href="/exams"
          aria-label="Back to Examinations"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeftIcon className="size-5" aria-hidden="true" />
        </Link>
        <span className="truncate text-lg font-semibold tracking-tight text-foreground">
          Examination Details
        </span>
      </div>

      {/* Main Title + Tags Row */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <Link
              href="/exams"
              aria-label="Back to Examinations"
              className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted lg:inline-flex"
            >
              <ArrowLeftIcon className="size-5" aria-hidden="true" />
            </Link>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {exam.name}
            </h1>
          </div>

          <ExamAvailabilityBadge
            status={exam.availability_status}
            className="hidden px-3 py-1.5 text-xs sm:inline-flex"
          />
        </div>

        {/* Pill Tags Row (Online Exam / Offline Exam, Courses, Subjects) */}
        <div className="flex flex-wrap items-center gap-2 lg:pl-10">
          <ExamTypeBadge examinationType={exam.examination_type} verbose />
          <ExamAvailabilityBadge
            status={exam.availability_status}
            className="sm:hidden"
          />
          {exam.courses.map((course) => (
            <Badge
              key={course.id}
              variant="secondary"
              className="rounded-md px-2.5 py-1 text-xs font-medium"
            >
              {course.name}
            </Badge>
          ))}
          {exam.subjects.map((subject) => (
            <Badge
              key={subject.id}
              variant="secondary"
              className="rounded-md px-2.5 py-1 text-xs font-medium"
            >
              {subject.name}
            </Badge>
          ))}
        </div>
      </div>

      {/* Responsive 2-column layout matching reference screenshot */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        {/* Left Main Card */}
        <Card className="lg:col-span-8">
          <CardContent className="divide-y divide-border p-0">
            {/* Section 1: Examination Details */}
            <section className="space-y-4 p-5 sm:p-6">
              <h2 className="text-base font-semibold text-foreground">
                Examination Details
              </h2>

              {/* Desktop 4-col grid matching screenshot */}
              <div className="hidden grid-cols-2 gap-4 sm:grid xl:grid-cols-4">
                <DetailMetaCell
                  icon={CalendarIcon}
                  label="Exam Date"
                  value={dateLabel}
                />
                <DetailMetaCell
                  icon={ClockIcon}
                  label="Time"
                  value={timeRangeLabel ?? `Institute TZ (${timeZone})`}
                />
                <DetailMetaCell
                  icon={HourglassIcon}
                  label="Duration"
                  value={durationLabel ?? "Not specified"}
                />
                <DetailMetaCell
                  icon={AwardIcon}
                  label="Total Marks"
                  value={totalMarksLabel}
                />
              </div>

              {/* Mobile key-value rows matching phone mockup */}
              <dl className="divide-y divide-border/70 sm:hidden">
                <MobileKeyValueRow
                  icon={CalendarIcon}
                  label="Date"
                  value={dateLabel}
                />
                <MobileKeyValueRow
                  icon={ClockIcon}
                  label="Time"
                  value={timeRangeLabel ?? `Institute TZ (${timeZone})`}
                />
                <MobileKeyValueRow
                  icon={HourglassIcon}
                  label="Duration"
                  value={durationLabel ?? "Not specified"}
                />
                <MobileKeyValueRow
                  icon={AwardIcon}
                  label="Total Marks"
                  value={totalMarksLabel}
                />
              </dl>

              {exam.description ? (
                <p className="border-t border-border/60 pt-3.5 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                  {exam.description}
                </p>
              ) : null}

              <p className="text-xs text-muted-foreground">
                Schedule shown in institute timezone:{" "}
                <span className="font-medium text-foreground">{timeZone}</span>
              </p>
            </section>

            {/* Section 2: Mode-specific details */}
            {isOnline ? (
              <>
                {/* Marking Scheme (Online Competitive) */}
                {exam.marking.positive_marks !== null ||
                exam.marking.negative_marks !== null ? (
                  <section className="space-y-3 p-5 sm:p-6">
                    <div className="flex items-center gap-2">
                      <AwardIcon
                        className="size-4.5 text-foreground/80"
                        aria-hidden="true"
                      />
                      <h2 className="text-base font-semibold text-foreground">
                        Marking Scheme
                      </h2>
                    </div>

                    <ul className="space-y-2.5 text-sm">
                      {exam.marking.positive_marks !== null ? (
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2Icon
                            className="mt-0.5 size-4 shrink-0 text-success"
                            aria-hidden="true"
                          />
                          <span className="text-foreground tabular-nums">
                            <span className="font-semibold">
                              +{formatMarksNumber(exam.marking.positive_marks)}
                            </span>{" "}
                            total positive marks
                            {exam.total_questions !== null &&
                            exam.total_questions > 0
                              ? ` across ${exam.total_questions} ${
                                  exam.total_questions === 1
                                    ? "question"
                                    : "questions"
                                }`
                              : ""}
                          </span>
                        </li>
                      ) : null}

                      {exam.marking.negative_marks !== null ? (
                        <li className="flex items-start gap-2.5">
                          {exam.marking.negative_marks > 0 ? (
                            <MinusCircleIcon
                              className="mt-0.5 size-4 shrink-0 text-error"
                              aria-hidden="true"
                            />
                          ) : (
                            <InfoIcon
                              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-foreground tabular-nums">
                            {exam.marking.negative_marks > 0 ? (
                              <>
                                <span className="font-semibold">
                                  −
                                  {formatMarksNumber(
                                    exam.marking.negative_marks
                                  )}
                                </span>{" "}
                                total negative marking penalty across exam
                                questions
                              </>
                            ) : (
                              "No negative marking for incorrect answers"
                            )}
                          </span>
                        </li>
                      ) : null}
                    </ul>
                  </section>
                ) : null}

                {/* Attempt Limit & Participation */}
                <section className="space-y-3 p-5 sm:p-6">
                  <div className="flex items-center gap-2">
                    <LayersIcon
                      className="size-4.5 text-foreground/80"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-semibold text-foreground">
                      Attempt Limit
                    </h2>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
                      <CheckCircle2Icon
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="font-medium">
                        {formatAttemptLimitLabel(
                          exam.attempt_availability
                            .maximum_attempts_per_enrollment
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground tabular-nums">
                      <span>
                        Used:{" "}
                        <strong className="font-semibold text-foreground">
                          {exam.attempt_availability.attempts_used}
                        </strong>
                      </span>
                      <span>
                        Remaining:{" "}
                        <strong className="font-semibold text-foreground">
                          {exam.attempt_availability.attempts_remaining === null
                            ? "Unlimited"
                            : exam.attempt_availability.attempts_remaining}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        Attempt status:
                        <Badge
                          variant={
                            getAttemptStatusMeta(
                              exam.attempt_availability.status
                            ).variant
                          }
                          className="rounded-md px-2 py-0.5 text-[11px]"
                        >
                          {
                            getAttemptStatusMeta(
                              exam.attempt_availability.status
                            ).label
                          }
                        </Badge>
                      </span>
                    </div>
                  </div>
                </section>
              </>
            ) : (
              /* Offline Papers & Schedule (strictly read-only, real backend fields only) */
              <section className="space-y-3.5 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <CalendarCheck2Icon
                    className="size-4.5 text-foreground/80"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold text-foreground">
                    Papers &amp; Schedule
                  </h2>
                </div>

                {exam.papers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No individual paper schedule has been published yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {exam.papers.map((paper) => (
                      <OfflinePaperRow
                        key={paper.id}
                        paper={paper}
                        timeZone={timeZone}
                        attendanceStatuses={
                          attendanceByPaperId.get(paper.id) ?? []
                        }
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
                  <InfoIcon
                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Examination venue and reporting time are shared separately
                    by your institute if not listed above.
                  </span>
                </div>
              </section>
            )}

            {/* Section 3: Instructions */}
            <section className="space-y-3 p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <MessageSquareTextIcon
                  className="size-4.5 text-foreground/80"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-foreground">
                  Instructions
                </h2>
              </div>

              {instructionLines.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/90">
                  {instructionLines.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No additional instructions were provided by your institute.
                </p>
              )}
            </section>

            {/* Section 4: Participation & Eligibility (multi-enrollment safe) */}
            {exam.participation.length > 0 ? (
              <section className="space-y-3 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <UsersIcon
                    className="size-4.5 text-foreground/80"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold text-foreground">
                    Participation &amp; Eligibility
                  </h2>
                </div>

                <div className="space-y-2">
                  {exam.participation.map((entry) => {
                    const courseName =
                      exam.courses.find(
                        (course) => course.id === entry.course_id
                      )?.name ?? null
                    const batchName =
                      exam.batches.find((batch) => batch.id === entry.batch_id)
                        ?.name ?? null
                    return (
                      <div
                        key={entry.enrollment_id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {courseName ?? "Enrolled course"}
                          </p>
                          {batchName ? (
                            <p className="truncate text-xs text-muted-foreground">
                              Batch: {batchName}
                            </p>
                          ) : null}
                        </div>
                        <ExamParticipationBadge status={entry.status} />
                      </div>
                    )
                  })}
                </div>
              </section>
            ) : null}

            {/* Section 5: Result Availability */}
            <section className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <ShieldCheckIcon
                  className={cn(
                    "size-4.5 shrink-0",
                    exam.result.published
                      ? "text-success"
                      : "text-muted-foreground"
                  )}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Official Results
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {exam.result.published
                      ? exam.result.published_at
                        ? `Published on ${formatInstituteDateTime(exam.result.published_at, timeZone) ?? exam.result.published_at}`
                        : "Official results have been published by your institute."
                      : "Results have not been published yet."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Badge
                  variant={exam.result.published ? "success" : "secondary"}
                  className="rounded-md px-2.5 py-1 text-xs"
                >
                  {exam.result.published ? "Published" : "Pending"}
                </Badge>
                {exam.result.published ? (
                  <Link
                    href={`/exams/results/${encodeURIComponent(exam.id)}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-8"
                    )}
                  >
                    View Result
                  </Link>
                ) : null}
              </div>
            </section>
          </CardContent>
        </Card>

        {/* Right Sidebar: Exam Status + Quick Info */}
        <div className="space-y-4 lg:col-span-4">
          {/* Exam Status Card */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="text-base font-semibold text-foreground">
                Exam Status
              </h2>

              {isOnline ? (
                <OnlineStatusBox
                  exam={exam}
                  countdown={countdown}
                  timeZone={timeZone}
                  integrationReason={integrationPoint?.reason ?? ""}
                  eligibleForAttempt={
                    integrationPoint?.eligibleForFutureAttempt ?? false
                  }
                  isInProgress={integrationPoint?.isInProgress ?? false}
                  onStartOrResume={() => setStartDialogOpen(true)}
                />
              ) : (
                <OfflineStatusBox
                  exam={exam}
                  dateLabel={dateLabel}
                  timeRangeLabel={timeRangeLabel}
                  timeZone={timeZone}
                />
              )}
            </CardContent>
          </Card>

          {/* Quick Info Card */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="text-base font-semibold text-foreground">
                Quick Info
              </h2>

              <dl className="divide-y divide-border text-sm">
                {isOnline && exam.total_questions !== null ? (
                  <QuickInfoRow
                    icon={ListChecksIcon}
                    label="Total Questions"
                    value={String(exam.total_questions)}
                    tabular
                  />
                ) : null}

                {!isOnline && exam.papers.length > 0 ? (
                  <QuickInfoRow
                    icon={FileTextIcon}
                    label="Papers"
                    value={String(exam.papers.length)}
                    tabular
                  />
                ) : null}

                <QuickInfoRow
                  icon={InfoIcon}
                  label="Type"
                  value={isOnline ? "Online Competitive" : "Offline (Written)"}
                />

                <QuickInfoRow
                  icon={AwardIcon}
                  label="Category"
                  value={formatExamCategoryLabel(exam.exam_type)}
                />

                {exam.courses.length > 0 ? (
                  <QuickInfoRow
                    icon={BookOpenIcon}
                    label={exam.courses.length > 1 ? "Courses" : "Course"}
                    value={exam.courses.map((item) => item.name).join(", ")}
                  />
                ) : null}

                {exam.subjects.length > 0 ? (
                  <QuickInfoRow
                    icon={LayersIcon}
                    label={exam.subjects.length > 1 ? "Subjects" : "Subject"}
                    value={exam.subjects.map((item) => item.name).join(", ")}
                  />
                ) : null}

                {exam.batches.length > 0 ? (
                  <QuickInfoRow
                    icon={UsersIcon}
                    label={exam.batches.length > 1 ? "Batches" : "Batch"}
                    value={exam.batches.map((item) => item.name).join(", ")}
                  />
                ) : null}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Mobile full-width Back button matching phone reference mockup */}
      <div className="pt-1 lg:hidden">
        <Link
          href="/exams"
          className={cn(
            buttonVariants({ variant: "secondary", size: "default" }),
            "w-full border border-input bg-card text-primary hover:bg-primary-soft"
          )}
        >
          Back
        </Link>
      </div>

      {/* SP-12 Online Examination Start / Resume Confirmation Modal */}
      {isOnline ? (
        <ExamStartDialog
          open={startDialogOpen}
          onOpenChange={setStartDialogOpen}
          instituteId={instituteId}
          exam={exam}
          instructionLines={instructionLines}
          onRefreshExam={() => void detailQuery.refetch()}
        />
      ) : null}
    </div>
  )
}

function OnlineStatusBox({
  exam,
  countdown,
  timeZone,
  integrationReason,
  eligibleForAttempt,
  isInProgress,
  onStartOrResume,
}: {
  exam: StudentExam
  countdown: { label: string; expired: boolean } | null
  timeZone: string
  integrationReason: string
  eligibleForAttempt: boolean
  isInProgress: boolean
  onStartOrResume: () => void
}) {
  const isUpcoming = exam.availability_status === "upcoming"
  const isAvailableOrActive =
    exam.availability_status === "available" ||
    exam.availability_status === "in_progress"
  const statusMeta = getExamAvailabilityMeta(exam.availability_status)

  const toneClass = isUpcoming
    ? "border-primary/15 bg-primary-soft/65"
    : isAvailableOrActive
      ? "border-success/25 bg-success-soft/55"
      : exam.availability_status === "missed"
        ? "border-error/25 bg-error-soft/55"
        : "border-border bg-surface-subtle"

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border px-4 py-6 text-center",
        toneClass
      )}
    >
      <div
        className={cn(
          "mb-2.5 flex size-10 items-center justify-center rounded-full",
          isUpcoming
            ? "bg-primary-soft text-primary"
            : isAvailableOrActive
              ? "bg-success-soft text-success-soft-foreground"
              : exam.availability_status === "missed"
                ? "bg-error-soft text-error-soft-foreground"
                : "bg-secondary text-muted-foreground"
        )}
        aria-hidden="true"
      >
        {isUpcoming ? (
          <ClockIcon className="size-5" />
        ) : isAvailableOrActive ? (
          <CheckCircle2Icon className="size-5" />
        ) : (
          <CalendarIcon className="size-5" />
        )}
      </div>

      {isUpcoming && countdown ? (
        <>
          <p className="text-sm font-medium text-foreground">Starts in</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-primary-soft-foreground tabular-nums sm:text-[28px]">
            {countdown.label}
          </p>
          {exam.scheduled_start_at ? (
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {formatInstituteDateTime(exam.scheduled_start_at, timeZone)}
            </p>
          ) : null}
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {integrationReason}
          </p>
        </>
      ) : (
        <>
          <p className="text-base font-semibold text-foreground">
            {statusMeta.label}
          </p>
          {isAvailableOrActive && countdown ? (
            <p className="mt-1 text-xs font-medium text-foreground/80 tabular-nums">
              Window closes in{" "}
              <span className="font-mono font-semibold">{countdown.label}</span>
            </p>
          ) : null}
          {exam.scheduled_end_at && !isUpcoming && !isAvailableOrActive ? (
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Window ended{" "}
              {formatInstituteDateTime(exam.scheduled_end_at, timeZone)}
            </p>
          ) : null}
          <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
            {integrationReason}
          </p>
          {eligibleForAttempt || isInProgress ? (
            <Button
              type="button"
              onClick={onStartOrResume}
              className="mt-4 h-11 w-full"
            >
              <PlayIcon className="size-4" aria-hidden="true" />
              <span>{isInProgress ? "Resume Exam" : "Start Exam"}</span>
            </Button>
          ) : null}
        </>
      )}
    </div>
  )
}

function OfflineStatusBox({
  exam,
  dateLabel,
  timeRangeLabel,
  timeZone,
}: {
  exam: StudentExam
  dateLabel: string
  timeRangeLabel: string | null
  timeZone: string
}) {
  const statusMeta = getExamAvailabilityMeta(exam.availability_status)
  const isUpcoming = exam.availability_status === "upcoming"
  const isActive =
    exam.availability_status === "available" ||
    exam.availability_status === "in_progress"

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border px-4 py-6 text-center",
        isUpcoming
          ? "border-primary/15 bg-primary-soft/65"
          : isActive
            ? "border-success/25 bg-success-soft/55"
            : exam.availability_status === "missed"
              ? "border-error/25 bg-error-soft/55"
              : "border-border bg-surface-subtle"
      )}
    >
      <div className="mb-2 flex items-center gap-2 text-primary-soft-foreground">
        <CalendarCheck2Icon className="size-5 text-primary" aria-hidden="true" />
        <span className="text-lg font-semibold text-foreground">
          {statusMeta.label}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        {exam.availability_status === "completed"
          ? "Concluded on"
          : exam.availability_status === "cancelled"
            ? "Was scheduled for"
            : "Scheduled for"}
      </p>
      <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
        {dateLabel}
      </p>
      {timeRangeLabel ? (
        <p className="mt-0.5 text-xs font-medium text-muted-foreground tabular-nums">
          {timeRangeLabel}
        </p>
      ) : (
        <p className="mt-0.5 text-xs text-muted-foreground">
          {timeZone}
        </p>
      )}

      {exam.result.published ? (
        <Badge variant="success" className="mt-3 rounded-md px-2.5 py-1 text-[11px]">
          Official results published
        </Badge>
      ) : null}
    </div>
  )
}

function OfflinePaperRow({
  paper,
  timeZone,
  attendanceStatuses,
}: {
  paper: StudentExamPaper
  timeZone: string
  attendanceStatuses: string[]
}) {
  const paperDate = formatInstituteDate(paper.starts_at, timeZone)
  const paperTime = formatExamTimeRange(paper.starts_at, paper.ends_at, timeZone)
  const paperDuration = formatDurationLabel(paper.duration_minutes, {
    compact: true,
  })
  const primaryAttendance = attendanceStatuses[0] ?? null

  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface-subtle p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{paper.title}</p>
          {paper.subject ? (
            <p className="text-xs text-muted-foreground">
              {paper.subject.name}
              {paper.subject.code ? ` (${paper.subject.code})` : ""}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant="outline" className="rounded-md px-2 py-0.5 text-[11px] tabular-nums">
            {formatMarksNumber(paper.maximum_marks)} marks
          </Badge>
          {primaryAttendance && primaryAttendance !== "pending" ? (
            <ExamParticipationBadge status={primaryAttendance} />
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
        {paperDate ? (
          <span className="inline-flex items-center gap-1">
            <CalendarIcon className="size-3.5" aria-hidden="true" />
            {paperDate}
          </span>
        ) : null}
        {paperTime ? (
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="size-3.5" aria-hidden="true" />
            {paperTime}
          </span>
        ) : null}
        {paperDuration ? (
          <span className="inline-flex items-center gap-1">
            <HourglassIcon className="size-3.5" aria-hidden="true" />
            {paperDuration}
          </span>
        ) : null}
      </div>

      {paper.instructions ? (
        <p className="border-t border-border/70 pt-2 text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
          {paper.instructions}
        </p>
      ) : null}
    </div>
  )
}

function DetailMetaCell({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
          {value}
        </p>
      </div>
    </div>
  )
}

function MobileKeyValueRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <dt className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </dt>
      <dd className="text-right font-semibold text-foreground tabular-nums">
        {value}
      </dd>
    </div>
  )
}

function QuickInfoRow({
  icon: Icon,
  label,
  value,
  tabular = false,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  tabular?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <dt className="flex shrink-0 items-center gap-2 text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </dt>
      <dd
        className={cn(
          "min-w-0 text-right font-semibold text-foreground",
          tabular && "tabular-nums"
        )}
      >
        {value}
      </dd>
    </div>
  )
}

function BackToExamsLink() {
  return (
    <div>
      <Link
        href="/exams"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
        <span>Back to My Examinations</span>
      </Link>
    </div>
  )
}

function collectInstructionLines(exam: StudentExam): string[] {
  const lines: string[] = []
  const seen = new Set<string>()

  const pushText = (raw: string | null | undefined) => {
    if (!raw) {
      return
    }
    for (const part of raw.split(/\r?\n/)) {
      const cleaned = part.replace(/^[-•*]\s+/, "").trim()
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned)
        lines.push(cleaned)
      }
    }
  }

  pushText(exam.submission_requirements)
  for (const paper of exam.papers) {
    pushText(paper.instructions)
  }
  return lines
}

function buildPaperAttendanceMap(exam: StudentExam): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const enrollment of exam.participation) {
    for (const paper of enrollment.papers) {
      const existing = map.get(paper.exam_subject_id) ?? []
      existing.push(paper.attendance_status)
      map.set(paper.exam_subject_id, existing)
    }
  }
  return map
}
