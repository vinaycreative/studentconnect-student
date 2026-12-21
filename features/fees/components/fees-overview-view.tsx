"use client"

import Link from "next/link"
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  FileTextIcon,
  InfoIcon,
  ReceiptIcon,
  WalletIcon,
} from "lucide-react"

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
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  AgreementStatusBadge,
} from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import {
  useFeeAgreements,
  useFeeSummary,
} from "@/features/fees/hooks/use-fees-data"
import {
  formatInstituteDate,
  formatLabel,
  formatMoney,
  mapFeesError,
  parseMoneyAmount,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

export function FeesOverviewView() {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  const summaryQuery = useFeeSummary(activeInstituteId, canQuery)
  const agreementsQuery = useFeeAgreements(
    activeInstituteId,
    { limit: 50, offset: 0 },
    canQuery
  )

  const summary = summaryQuery.data
  const agreements = agreementsQuery.data?.items ?? []
  const isLoading = summaryQuery.isLoading
  const errorMeta = summaryQuery.isError
    ? mapFeesError(summaryQuery.error)
    : null
  const agreementsErrorMeta = agreementsQuery.isError
    ? mapFeesError(agreementsQuery.error)
    : null

  const overdueAmount = parseMoneyAmount(summary?.overdue_amount)
  const upcomingAmount = parseMoneyAmount(summary?.upcoming_installment_amount)
  const hasOverdue = overdueAmount > 0
  const isMultiCurrency = summary?.currency === "MULTI"
  const nextDueLabel = formatInstituteDate(
    summary?.upcoming_installment_due_date,
    timeZone
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeesPageHeader
        subtitle={`Authoritative balances, schedules, payments, and receipts · Dates in ${timeZone}`}
      />

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <Card key={idx} size="sm">
                <CardContent className="space-y-2 py-3.5">
                  <div className="h-3.5 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-7 w-28 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="pt-4">
              <DashboardSectionSkeleton rows={3} />
            </CardContent>
          </Card>
        </div>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void summaryQuery.refetch()}
          isRetrying={summaryQuery.isFetching}
        />
      ) : !summary ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={WalletIcon}
              tone="secondary"
              title="Fee summary unavailable"
              description="Financial information is currently unavailable for your profile."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Multi-currency notice */}
          {isMultiCurrency ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
              <InfoIcon
                className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                Your enrollments use multiple currencies. Review course-wise
                cards and individual agreements below for currency-specific
                amounts.
              </p>
            </div>
          ) : null}

          {/* KPI Summary Strip */}
          <section
            aria-label="Fee summary totals"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <SummaryTile
              label="Total Agreed Fees"
              value={formatMoney(summary.total_agreed_fees, summary.currency)}
              sublabel={
                summary.effective_fee_amount !== summary.total_agreed_fees
                  ? `Effective: ${formatMoney(summary.effective_fee_amount, summary.currency)}`
                  : "Agreed fee amount"
              }
              icon={FileTextIcon}
              iconTone="bg-info-soft text-info-soft-foreground"
            />
            <SummaryTile
              label="Total Paid"
              value={formatMoney(summary.total_paid_amount, summary.currency)}
              sublabel="Net collections"
              icon={CheckCircle2Icon}
              iconTone="bg-success-soft text-success-soft-foreground"
              valueTone="text-success-soft-foreground"
            />
            <SummaryTile
              label="Outstanding Balance"
              value={formatMoney(summary.outstanding_balance, summary.currency)}
              sublabel={
                parseMoneyAmount(summary.outstanding_balance) <= 0
                  ? "Fully settled"
                  : "Remaining payable"
              }
              icon={WalletIcon}
              iconTone="bg-warning-soft text-warning-soft-foreground"
            />
            <SummaryTile
              label="Overdue Amount"
              value={formatMoney(summary.overdue_amount, summary.currency)}
              sublabel={hasOverdue ? "Requires attention" : "No overdue dues"}
              icon={AlertTriangleIcon}
              iconTone={
                hasOverdue
                  ? "bg-error-soft text-error-soft-foreground"
                  : "bg-muted text-muted-foreground"
              }
              valueTone={hasOverdue ? "text-error-soft-foreground" : undefined}
            />
          </section>

          {/* Upcoming Installment Highlight */}
          <Card
            className={cn(
              hasOverdue
                ? "border-error/25 bg-error-soft/30"
                : "border-primary/15 bg-gradient-to-br from-primary-soft/60 to-card"
            )}
          >
            <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl",
                    hasOverdue
                      ? "bg-error-soft text-error-soft-foreground"
                      : "bg-primary-soft text-primary"
                  )}
                  aria-hidden="true"
                >
                  {hasOverdue ? (
                    <AlertTriangleIcon className="size-5" />
                  ) : (
                    <CalendarClockIcon className="size-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {hasOverdue
                      ? "Overdue Balance & Next Installment"
                      : "Upcoming Installment"}
                  </p>
                  {nextDueLabel && upcomingAmount > 0 ? (
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                        {formatMoney(
                          summary.upcoming_installment_amount,
                          summary.currency
                        )}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        Due {nextDueLabel}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-sm font-medium text-foreground">
                      {hasOverdue
                        ? "You have overdue installments awaiting settlement."
                        : "No upcoming installments scheduled right now."}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 pl-13 sm:pl-0">
                {hasOverdue ? (
                  <Link
                    href="/fees/installments?status=overdue"
                    className={buttonVariants({
                      variant: "destructive",
                      size: "sm",
                    })}
                  >
                    <span>View Overdue</span>
                    <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
                <Link
                  href="/fees/installments"
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <span>Schedule</span>
                  <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Course-wise Fee Summaries */}
          <Card aria-labelledby="course-fee-summaries-title">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-8 items-center justify-center rounded-lg bg-info-soft text-info-soft-foreground"
                  aria-hidden="true"
                >
                  <BookOpenIcon className="size-4" />
                </div>
                <div>
                  <CardTitle id="course-fee-summaries-title">
                    Course-wise Fee Summary
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Authoritative totals grouped by course and currency
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {summary.course_summaries.length === 0 ? (
                <DashboardSectionEmpty
                  icon={BookOpenIcon}
                  tone="info"
                  title="No course fee summaries yet"
                  description="Course-wise totals will appear once a fee agreement is assigned to your enrollments."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {summary.course_summaries.map((item) => {
                    const itemOverdue =
                      parseMoneyAmount(item.overdue_amount) > 0
                    const itemOutstanding = parseMoneyAmount(
                      item.outstanding_balance
                    )
                    const itemNextDue = formatInstituteDate(
                      item.upcoming_installment_due_date,
                      timeZone
                    )
                    const adjAmount = parseMoneyAmount(
                      item.effective_adjustment_amount
                    )
                    return (
                      <div
                        key={`${item.course.id}:${item.currency}`}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.course.name}
                            </p>
                            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {item.course.code} · {item.currency}
                            </p>
                          </div>
                          <Badge
                            variant={
                              itemOverdue
                                ? "error"
                                : itemOutstanding <= 0
                                  ? "success"
                                  : "warning"
                            }
                          >
                            {itemOverdue
                              ? "Overdue"
                              : itemOutstanding <= 0
                                ? "Paid"
                                : "Balance Due"}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/80 pt-3 text-xs">
                          <MetricRow
                            label="Agreed"
                            value={formatMoney(
                              item.total_agreed_fees,
                              item.currency
                            )}
                          />
                          <MetricRow
                            label="Effective"
                            value={formatMoney(
                              item.effective_fee_amount,
                              item.currency
                            )}
                          />
                          <MetricRow
                            label="Paid"
                            value={formatMoney(
                              item.total_paid_amount,
                              item.currency
                            )}
                            valueClass="text-success-soft-foreground"
                          />
                          <MetricRow
                            label="Outstanding"
                            value={formatMoney(
                              item.outstanding_balance,
                              item.currency
                            )}
                          />
                          {itemOverdue ? (
                            <MetricRow
                              label="Overdue"
                              value={formatMoney(
                                item.overdue_amount,
                                item.currency
                              )}
                              valueClass="text-error-soft-foreground"
                            />
                          ) : null}
                          {adjAmount !== 0 ? (
                            <MetricRow
                              label="Net Adjustments"
                              value={formatMoney(
                                item.effective_adjustment_amount,
                                item.currency
                              )}
                            />
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-xs">
                          {itemNextDue &&
                          parseMoneyAmount(item.upcoming_installment_amount) >
                            0 ? (
                            <span className="text-muted-foreground tabular-nums">
                              Next:{" "}
                              <strong className="font-semibold text-foreground">
                                {formatMoney(
                                  item.upcoming_installment_amount,
                                  item.currency
                                )}
                              </strong>{" "}
                              due {itemNextDue}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              No upcoming installment
                            </span>
                          )}
                          <Link
                            href={`/fees/installments?course=${encodeURIComponent(item.course.id)}`}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>Installments</span>
                            <ArrowRightIcon
                              className="size-3"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Individual Fee Agreements */}
          <Card aria-labelledby="fee-agreements-title">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary"
                  aria-hidden="true"
                >
                  <ReceiptIcon className="size-4" />
                </div>
                <div>
                  <CardTitle id="fee-agreements-title">
                    Fee Agreements
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Independent fee agreements across your course enrollments
                  </CardDescription>
                </div>
              </div>
              {agreements.length > 0 ? (
                <CardAction>
                  <Badge variant="secondary" className="tabular-nums">
                    {agreementsQuery.data?.pagination.total ?? agreements.length}
                  </Badge>
                </CardAction>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-2.5">
              {agreementsQuery.isLoading ? (
                <DashboardSectionSkeleton rows={2} />
              ) : agreementsErrorMeta ? (
                <DashboardSectionError
                  title={agreementsErrorMeta.title}
                  message={agreementsErrorMeta.message}
                  retryable={agreementsErrorMeta.retryable}
                  onRetry={() => void agreementsQuery.refetch()}
                  isRetrying={agreementsQuery.isFetching}
                />
              ) : agreements.length === 0 ? (
                <DashboardSectionEmpty
                  icon={ReceiptIcon}
                  tone="secondary"
                  title="No fee agreements assigned"
                  description="Once your institute creates a fee agreement for your enrollment, it will appear here with full breakdowns."
                />
              ) : (
                agreements.map((agreement) => {
                  const nextDue = formatInstituteDate(
                    agreement.financial_summary.next_due_date,
                    timeZone
                  )
                  return (
                    <Link
                      key={agreement.id}
                      href={`/fees/agreements/${encodeURIComponent(agreement.id)}`}
                      className="group flex flex-col gap-3 rounded-xl border border-border bg-surface-subtle p-3.5 transition-colors outline-none hover:border-primary/35 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                            {agreement.enrollment.course?.name ??
                              "Course Enrollment"}
                          </p>
                          <AgreementStatusBadge
                            status={agreement.agreement_status}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          <span className="font-mono">
                            {agreement.enrollment.enrollment_code}
                          </span>
                          {agreement.enrollment.branch
                            ? ` · ${agreement.enrollment.branch.name}`
                            : ""}
                          {` · ${formatLabel(agreement.enrollment.status)}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs sm:justify-end">
                        <div className="min-w-20">
                          <p className="text-[11px] text-muted-foreground">
                            Effective
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatMoney(
                              agreement.effective_amount,
                              agreement.currency
                            )}
                          </p>
                        </div>
                        <div className="min-w-20">
                          <p className="text-[11px] text-muted-foreground">
                            Paid
                          </p>
                          <p className="font-semibold text-success-soft-foreground tabular-nums">
                            {formatMoney(
                              agreement.financial_summary.paid_amount,
                              agreement.currency
                            )}
                          </p>
                        </div>
                        <div className="min-w-24">
                          <p className="text-[11px] text-muted-foreground">
                            Outstanding
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatMoney(
                              agreement.financial_summary.outstanding_balance,
                              agreement.currency
                            )}
                          </p>
                          {nextDue ? (
                            <p className="text-[10px] text-muted-foreground tabular-nums">
                              Next: {nextDue}
                            </p>
                          ) : null}
                        </div>
                        <ArrowRightIcon
                          className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary sm:block"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  )
                })
              )}
            </CardContent>
          </Card>

          {/* Read-only notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            <InfoIcon
              className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              This portal provides read-only access to your official fee
              records. Contact your institute administration for payment
              collection, discounts, installment changes, or refund inquiries.
            </p>
          </div>
        </>
      )}
    </div>
  )
}

function SummaryTile({
  label,
  value,
  sublabel,
  icon: Icon,
  iconTone,
  valueTone,
}: {
  label: string
  value: string
  sublabel: string
  icon: React.ComponentType<{ className?: string }>
  iconTone: string
  valueTone?: string
}) {
  return (
    <Card size="sm">
      <CardContent className="flex h-full flex-col justify-between gap-2.5 py-3.5">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            iconTone
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p
            className={cn(
              "mt-0.5 truncate text-lg font-bold tracking-tight text-foreground tabular-nums sm:text-xl",
              valueTone
            )}
          >
            {value}
          </p>
          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
            {sublabel}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

function MetricRow({
  label,
  value,
  valueClass,
}: {
  label: string
  value: string
  valueClass?: string
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p
        className={cn(
          "truncate font-semibold text-foreground tabular-nums",
          valueClass
        )}
      >
        {value}
      </p>
    </div>
  )
}
