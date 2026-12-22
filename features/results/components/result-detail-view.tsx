"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeftIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  CircleIcon,
  ClockIcon,
  EyeIcon,
  InfoIcon,
  ListChecksIcon,
  TargetIcon,
  TrophyIcon,
  XCircleIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDate,
  formatInstituteDateTime,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { isValidUuid } from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  computeAccuracyPercentage,
  formatElapsedTime,
} from "@/features/practice/utils"
import { CompetitiveReviewPanel } from "@/features/results/components/competitive-review-panel"
import { PerformanceDonutChart } from "@/features/results/components/result-breakdown-chart"
import {
  useOfficialExamResultDetail,
} from "@/features/results/hooks/use-exam-results"
import type {
  ExamResultDetailEntry,
  ResultDetailTabId,
} from "@/features/results/types"
import {
  getPublicationStatusMeta,
  getResultOutcomeMeta,
  mapResultsError,
} from "@/features/results/utils"
import { cn } from "@/lib/utils"

export function ResultDetailView({ examId }: { examId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const isValid = isValidUuid(examId)
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <ResultDetailContent
      key={`${activeInstituteId}:${examId}`}
      instituteId={activeInstituteId}
      examId={examId}
      isValid={isValid}
      isTransitioning={isTransitioning}
      timeZone={timeZone}
    />
  )
}

function ResultDetailContent({
  instituteId,
  examId,
  isValid,
  isTransitioning,
  timeZone,
}: {
  instituteId: string
  examId: string
  isValid: boolean
  isTransitioning: boolean
  timeZone: string
}) {
  const searchParams = useSearchParams()
  const attemptIdParam = searchParams.get("attemptId")
  const initialTabParam = searchParams.get("tab")

  const canQuery = Boolean(instituteId) && !isTransitioning && isValid
  const detailQuery = useOfficialExamResultDetail(instituteId, examId, canQuery)

  const [activeTab, setActiveTab] = React.useState<ResultDetailTabId>(
    initialTabParam === "review"
      ? "review"
      : initialTabParam === "analysis"
        ? "analysis"
        : "overview"
  )
  const [selectedIndex, setSelectedIndex] = React.useState(0)

  if (!isValid) {
    return (
      <div className="space-y-4">
        <BackToResultsLink />
        <DashboardSectionError
          title="Invalid result link"
          message="The requested examination result identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  if (detailQuery.isLoading) {
    return <DashboardSectionSkeleton rows={6} />
  }

  if (detailQuery.isError || !detailQuery.data) {
    const mapped = mapResultsError(detailQuery.error)
    return (
      <div className="space-y-4">
        <BackToResultsLink />
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    )
  }

  const { examination, results } = detailQuery.data
  if (results.length === 0) {
    return (
      <div className="space-y-4">
        <BackToResultsLink />
        <DashboardSectionError
          title="No result available"
          message="No published examination result was found for your current enrollments."
          retryable={false}
        />
      </div>
    )
  }

  const preferredIndex = attemptIdParam
    ? Math.max(
        0,
        results.findIndex((r) => r.attempt_id === attemptIdParam)
      )
    : selectedIndex
  const entryIndex = Math.min(preferredIndex, results.length - 1)
  const entry: ExamResultDetailEntry = results[entryIndex]!

  const isCompetitive = Boolean(entry.attempt_id)
  const pubMeta = getPublicationStatusMeta(entry.publication_status)
  const outcomeMeta = getResultOutcomeMeta(entry.result_status)
  const summary = entry.attempt_summary
  const hasMarks =
    entry.obtained_marks !== null && entry.maximum_marks !== null

  const accuracy = computeAccuracyPercentage(
    summary?.correct_answers,
    summary?.incorrect_answers
  )
  const timeTaken = formatElapsedTime(summary?.started_at, summary?.submitted_at)
  const scoreSummaryLabel = hasMarks
    ? `${formatMarksNumber(entry.obtained_marks)} / ${formatMarksNumber(entry.maximum_marks)}${
        entry.percentage !== null
          ? ` (${formatPercentage(entry.percentage)})`
          : ""
      }`
    : null

  const tabs: Array<{ id: ResultDetailTabId; label: string }> = [
    { id: "overview", label: "Result Overview" },
    ...(isCompetitive
      ? [{ id: "review" as const, label: "Answer Review" }]
      : []),
    { id: "analysis", label: "Performance Analysis" },
  ]

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Breadcrumb matching top-right reference */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link href="/exams" className="hover:text-foreground">
          Examinations
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/exams/results" className="hover:text-foreground">
          Results
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-foreground">
          {examination.title}
        </span>
      </nav>

      {/* Main Header Card with Title, Tags & Tabs matching top-right reference */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <Link
              href="/exams/results"
              aria-label="Back to Results"
              className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
            >
              <ArrowLeftIcon className="size-5" aria-hidden="true" />
            </Link>
            <div className="min-w-0 space-y-1.5">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {examination.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={isCompetitive ? "default" : "secondary"}
                  className="rounded-md px-2.5 py-0.5 text-[11px]"
                >
                  {isCompetitive ? "Online Exam" : "Offline Exam"}
                </Badge>
                {entry.course ? (
                  <Badge
                    variant="secondary"
                    className="rounded-md px-2.5 py-0.5 text-[11px] font-medium"
                  >
                    {entry.course.name}
                  </Badge>
                ) : null}
                {entry.batch ? (
                  <Badge
                    variant="secondary"
                    className="rounded-md px-2.5 py-0.5 text-[11px] font-medium"
                  >
                    {entry.batch.name}
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={pubMeta.variant}
              className="gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
            >
              <CheckCircle2Icon className="size-3.5" aria-hidden="true" />
              <span>{pubMeta.label}</span>
            </Badge>
            {entry.publication_status === "published" ? (
              <Link
                href={`/progress/rankings/${encodeURIComponent(examId)}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-8 gap-1.5"
                )}
              >
                <TrophyIcon className="size-3.5" aria-hidden="true" />
                <span>View Ranking</span>
              </Link>
            ) : null}
          </div>
        </div>

        {/* Multi-enrollment / Multi-attempt picker */}
        {results.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2 lg:pl-11">
            {results.map((item, idx) => {
              const label = item.attempt_number
                ? `Attempt #${item.attempt_number}`
                : item.course?.name ?? `Enrollment ${idx + 1}`
              return (
                <button
                  key={`${item.enrollment_id}-${item.attempt_id ?? idx}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    idx === entryIndex
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle"
                  )}
                >
                  {label}
                </button>
              )
            })}
          </div>
        ) : null}

        {/* Underline Tab Bar matching UI reference */}
        <div
          role="tablist"
          aria-label="Result sections"
          className="flex gap-6 overflow-x-auto border-b border-border lg:pl-11"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative shrink-0 pb-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                {active ? (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                ) : null}
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      {activeTab === "review" && isCompetitive && entry.attempt_id ? (
        <CompetitiveReviewPanel
          instituteId={instituteId}
          examId={examId}
          attemptId={entry.attempt_id}
          scoreSummaryLabel={scoreSummaryLabel}
        />
      ) : activeTab === "analysis" ? (
        <PerformanceAnalysisTab
          entry={entry}
          isCompetitive={isCompetitive}
          accuracy={accuracy}
          timeTaken={timeTaken}
        />
      ) : (
        <OverviewTab
          entry={entry}
          examinationDate={examination.examination_date}
          isCompetitive={isCompetitive}
          outcomeMeta={outcomeMeta}
          pubMeta={pubMeta}
          accuracy={accuracy}
          timeTaken={timeTaken}
          timeZone={timeZone}
          onOpenReview={() => setActiveTab("review")}
        />
      )}
    </div>
  )
}

function OverviewTab({
  entry,
  examinationDate,
  isCompetitive,
  outcomeMeta,
  pubMeta,
  accuracy,
  timeTaken,
  timeZone,
  onOpenReview,
}: {
  entry: ExamResultDetailEntry
  examinationDate: string
  isCompetitive: boolean
  outcomeMeta: { label: string; variant: string }
  pubMeta: { label: string; description: string; variant: string }
  accuracy: number | null
  timeTaken: string | null
  timeZone: string
  onOpenReview: () => void
}) {
  const isPassed = entry.result_status?.toLowerCase() === "passed"
  const isFailed = entry.result_status?.toLowerCase() === "failed"
  const summary = entry.attempt_summary
  const hasMarks =
    entry.obtained_marks !== null && entry.maximum_marks !== null
  const publishedDateLabel = formatInstituteDateTime(entry.published_at, timeZone)
  const examDateLabel = formatInstituteDate(examinationDate, timeZone)

  return (
    <div className="space-y-4">
      {/* Note distinguishing immediately available score from final publication */}
      {entry.publication_status === "individual_score_available" ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-info/25 bg-info-soft/70 px-4 py-3 text-xs text-info-soft-foreground sm:text-sm">
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{pubMeta.description}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
        {/* Left Column: Hero Outcome Card + Result Summary */}
        <div className="space-y-4 lg:col-span-6">
          {/* Outcome Hero Card matching top-right reference */}
          <div
            className={cn(
              "rounded-2xl border p-5 sm:p-6",
              isPassed
                ? "border-success/25 bg-success-soft/55"
                : isFailed
                  ? "border-error/25 bg-error-soft/55"
                  : "border-primary/20 bg-primary-soft/55"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-full",
                    isPassed
                      ? "bg-success/15 text-success-soft-foreground"
                      : isFailed
                        ? "bg-error/15 text-error-soft-foreground"
                        : "bg-primary/15 text-primary"
                  )}
                  aria-hidden="true"
                >
                  <TrophyIcon className="size-6" />
                </div>
                <div>
                  <p
                    className={cn(
                      "text-xl font-bold tracking-tight",
                      isPassed
                        ? "text-success-soft-foreground"
                        : isFailed
                          ? "text-error-soft-foreground"
                          : "text-foreground"
                    )}
                  >
                    {entry.result_status ? outcomeMeta.label : pubMeta.label}
                  </p>
                  {hasMarks ? (
                    <p className="text-xs text-foreground/80 tabular-nums sm:text-sm">
                      You scored {formatMarksNumber(entry.obtained_marks)} out of{" "}
                      {formatMarksNumber(entry.maximum_marks)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-5 border-l border-border/70 pl-5">
                {entry.percentage !== null ? (
                  <div className="text-center">
                    <p
                      className={cn(
                        "text-2xl font-bold leading-none tabular-nums",
                        isPassed
                          ? "text-success-soft-foreground"
                          : isFailed
                            ? "text-error-soft-foreground"
                            : "text-foreground"
                      )}
                    >
                      {formatPercentage(entry.percentage)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Score</p>
                  </div>
                ) : null}

                {entry.grade ? (
                  <div className="text-center">
                    <div className="flex size-11 items-center justify-center rounded-full bg-card text-lg font-bold text-success-soft-foreground shadow-xs dark:shadow-none">
                      {entry.grade}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Grade</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Result Summary Card */}
          <Card>
            <CardContent className="space-y-3 p-5 sm:p-6">
              <h2 className="text-base font-bold text-foreground">
                Result Summary
              </h2>

              {isCompetitive && summary ? (
                <dl className="divide-y divide-border/70 text-sm tabular-nums">
                  <SummaryRow
                    icon={ListChecksIcon}
                    label="Total Questions"
                    value={String(summary.total_questions ?? "—")}
                  />
                  <SummaryRow
                    icon={CheckCircle2Icon}
                    iconClass="text-success"
                    label="Correct Answers"
                    value={String(summary.correct_answers ?? "—")}
                  />
                  <SummaryRow
                    icon={XCircleIcon}
                    iconClass="text-error"
                    label="Incorrect Answers"
                    value={String(summary.incorrect_answers ?? "—")}
                  />
                  <SummaryRow
                    icon={CircleIcon}
                    label="Unanswered"
                    value={String(summary.unanswered_questions ?? "—")}
                  />
                  {accuracy !== null ? (
                    <SummaryRow
                      icon={TargetIcon}
                      label="Accuracy"
                      value={`${accuracy}%`}
                    />
                  ) : null}
                  {timeTaken ? (
                    <SummaryRow
                      icon={ClockIcon}
                      label="Time Taken"
                      value={timeTaken}
                    />
                  ) : null}
                </dl>
              ) : (
                <dl className="divide-y divide-border/70 text-sm tabular-nums">
                  {examDateLabel ? (
                    <SummaryRow
                      icon={ClockIcon}
                      label="Examination Date"
                      value={examDateLabel}
                    />
                  ) : null}
                  <SummaryRow
                    icon={ListChecksIcon}
                    label="Papers"
                    value={String(entry.papers.length)}
                  />
                  <SummaryRow
                    icon={BarChart3Icon}
                    label="Marks Obtained"
                    value={
                      hasMarks
                        ? `${formatMarksNumber(entry.obtained_marks)} / ${formatMarksNumber(entry.maximum_marks)}`
                        : "—"
                    }
                  />
                  {publishedDateLabel ? (
                    <SummaryRow
                      icon={CheckCircle2Icon}
                      iconClass="text-success"
                      label="Published On"
                      value={publishedDateLabel}
                    />
                  ) : null}
                </dl>
              )}

              {isCompetitive && entry.attempt_id ? (
                <button
                  type="button"
                  onClick={onOpenReview}
                  className={cn(
                    buttonVariants({ variant: "default", size: "default" }),
                    "mt-3 h-11 w-full lg:hidden"
                  )}
                >
                  <EyeIcon className="size-4" aria-hidden="true" />
                  <span>Review Answers</span>
                </button>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Performance Breakdown Donut + Marks / Papers Breakdown */}
        <div className="space-y-4 lg:col-span-6">
          {isCompetitive && summary ? (
            <Card>
              <CardContent className="space-y-4 p-5 sm:p-6">
                <h2 className="text-base font-bold text-foreground">
                  Performance Breakdown
                </h2>
                <PerformanceDonutChart
                  percentage={entry.percentage}
                  correct={summary.correct_answers ?? 0}
                  incorrect={summary.incorrect_answers ?? 0}
                  unanswered={summary.unanswered_questions ?? 0}
                />
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardContent className="space-y-3 p-5 sm:p-6">
              <h2 className="text-base font-bold text-foreground">
                {entry.papers.length > 0 ? "Subject-wise Marks" : "Marks Breakdown"}
              </h2>

              {entry.papers.length > 0 ? (
                <div className="divide-y divide-border/70 text-sm">
                  {entry.papers.map((paper, idx) => {
                    const pOutcome = getResultOutcomeMeta(paper.outcome)
                    return (
                      <div
                        key={`${paper.title}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {paper.title}
                          </p>
                          <Badge
                            variant={pOutcome.variant}
                            className="mt-1 rounded-md px-2 py-0.5 text-[10px]"
                          >
                            {pOutcome.label}
                          </Badge>
                        </div>
                        <span className="font-bold text-foreground tabular-nums">
                          {paper.obtained_marks !== null &&
                          paper.maximum_marks !== null
                            ? `${formatMarksNumber(paper.obtained_marks)} / ${formatMarksNumber(paper.maximum_marks)}`
                            : paper.obtained_marks !== null
                              ? formatMarksNumber(paper.obtained_marks)
                              : "—"}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : null}

              <div className="flex items-center justify-between border-t border-border pt-3 text-sm font-bold text-foreground tabular-nums">
                <span>Total Marks</span>
                <span>
                  {hasMarks
                    ? `${formatMarksNumber(entry.obtained_marks)} / ${formatMarksNumber(entry.maximum_marks)}`
                    : "—"}
                </span>
              </div>

              {publishedDateLabel && isCompetitive ? (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Published on {publishedDateLabel}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function PerformanceAnalysisTab({
  entry,
  isCompetitive,
  accuracy,
  timeTaken,
}: {
  entry: ExamResultDetailEntry
  isCompetitive: boolean
  accuracy: number | null
  timeTaken: string | null
}) {
  const summary = entry.attempt_summary
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {isCompetitive && summary ? (
        <Card>
          <CardContent className="space-y-4 p-5 sm:p-6">
            <h2 className="text-base font-bold text-foreground">
              Question Distribution
            </h2>
            <PerformanceDonutChart
              percentage={entry.percentage}
              correct={summary.correct_answers ?? 0}
              incorrect={summary.incorrect_answers ?? 0}
              unanswered={summary.unanswered_questions ?? 0}
            />
            <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground tabular-nums">
              {accuracy !== null ? <span>Accuracy: {accuracy}%</span> : null}
              {timeTaken ? <span>Time Taken: {timeTaken}</span> : null}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className={cn(!isCompetitive && "lg:col-span-2")}>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-bold text-foreground">
            Paper-wise Performance
          </h2>
          {entry.papers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No per-paper breakdown is available for this examination.
            </p>
          ) : (
            <div className="space-y-4">
              {entry.papers.map((paper, idx) => {
                const pct =
                  paper.obtained_marks !== null &&
                  paper.maximum_marks !== null &&
                  paper.maximum_marks > 0
                    ? Math.max(
                        0,
                        Math.min(
                          100,
                          Math.round(
                            (paper.obtained_marks / paper.maximum_marks) * 100
                          )
                        )
                      )
                    : null
                return (
                  <div key={`${paper.title}-${idx}`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm tabular-nums">
                      <span className="font-semibold text-foreground">
                        {paper.title}
                      </span>
                      <span className="font-bold text-foreground">
                        {paper.obtained_marks !== null &&
                        paper.maximum_marks !== null
                          ? `${formatMarksNumber(paper.obtained_marks)} / ${formatMarksNumber(paper.maximum_marks)}${
                              pct !== null ? ` (${pct}%)` : ""
                            }`
                          : "—"}
                      </span>
                    </div>
                    {pct !== null ? <Progress value={pct} /> : null}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function SummaryRow({
  icon: Icon,
  iconClass,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  iconClass?: string
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="flex items-center gap-2.5 text-muted-foreground">
        <Icon
          className={cn("size-4 shrink-0", iconClass)}
          aria-hidden="true"
        />
        <span>{label}</span>
      </dt>
      <dd className="font-bold text-foreground">{value}</dd>
    </div>
  )
}

function BackToResultsLink() {
  return (
    <Link
      href="/exams/results"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Results</span>
    </Link>
  )
}
