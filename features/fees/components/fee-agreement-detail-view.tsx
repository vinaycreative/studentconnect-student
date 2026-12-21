"use client"

import Link from "next/link"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  CreditCardIcon,
  FileTextIcon,
  RotateCcwIcon,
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
  InstallmentDueStatusBadge,
  InstallmentPaymentStatusBadge,
} from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import { useFeeAgreementDetail } from "@/features/fees/hooks/use-fees-data"
import {
  formatInstituteDate,
  formatInstituteDateTime,
  formatLabel,
  formatMoney,
  mapFeesError,
  parseMoneyAmount,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

export function FeeAgreementDetailView({
  agreementId,
}: {
  agreementId: string
}) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  const query = useFeeAgreementDetail(activeInstituteId, agreementId, canQuery)
  const agreement = query.data
  const errorMeta = query.isError ? mapFeesError(query.error) : null

  const activeInstallments =
    agreement?.installments.filter((i) => i.schedule_status === "effective") ??
    []
  const supersededInstallments =
    agreement?.installments.filter((i) => i.schedule_status === "superseded") ??
    []

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/fees"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Fees Overview</span>
        </Link>
      </div>

      <FeesPageHeader
        title={agreement?.enrollment.course?.name ?? "Fee Agreement Details"}
        subtitle={
          agreement
            ? `Enrollment ${agreement.enrollment.enrollment_code}${
                agreement.enrollment.branch
                  ? ` · ${agreement.enrollment.branch.name}`
                  : ""
              } · Currency: ${agreement.currency}`
            : `Detailed course-wise fee agreement · Dates in ${timeZone}`
        }
      />

      {query.isLoading ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionSkeleton rows={4} />
          </CardContent>
        </Card>
      ) : errorMeta ? (
        <DashboardSectionError
          title={errorMeta.title}
          message={errorMeta.message}
          retryable={errorMeta.retryable}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      ) : !agreement ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={FileTextIcon}
              tone="secondary"
              title="Fee agreement not found"
              description="This fee agreement is unavailable for your student profile."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Banner */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>Agreement Summary</CardTitle>
                <AgreementStatusBadge status={agreement.agreement_status} />
              </div>
              <CardDescription className="text-xs tabular-nums">
                Agreed{" "}
                {formatInstituteDateTime(agreement.agreed_at, timeZone) ??
                  agreement.agreed_at}
                {agreement.enrollment.course?.code
                  ? ` · ${agreement.enrollment.course.code}`
                  : ""}
                {` · Enrollment ${formatLabel(agreement.enrollment.status)}`}
              </CardDescription>
              <CardAction>
                <Badge variant="outline" className="font-mono">
                  {agreement.currency}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <SummaryCell
                  label="Effective Fees"
                  value={formatMoney(
                    agreement.effective_amount,
                    agreement.currency
                  )}
                />
                <SummaryCell
                  label="Paid Amount"
                  value={formatMoney(
                    agreement.financial_summary.paid_amount,
                    agreement.currency
                  )}
                  valueClass="text-success-soft-foreground"
                />
                <SummaryCell
                  label="Outstanding Balance"
                  value={formatMoney(
                    agreement.financial_summary.outstanding_balance,
                    agreement.currency
                  )}
                />
                <SummaryCell
                  label="Overdue Amount"
                  value={formatMoney(
                    agreement.financial_summary.overdue_amount,
                    agreement.currency
                  )}
                  valueClass={
                    parseMoneyAmount(
                      agreement.financial_summary.overdue_amount
                    ) > 0
                      ? "text-error-soft-foreground"
                      : undefined
                  }
                />
              </div>

              {(parseMoneyAmount(
                agreement.financial_summary.unallocated_credit
              ) > 0 ||
                agreement.financial_summary.next_due_date) && (
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground tabular-nums">
                  {agreement.financial_summary.next_due_date ? (
                    <span>
                      Next due date:{" "}
                      <strong className="font-semibold text-foreground">
                        {formatInstituteDate(
                          agreement.financial_summary.next_due_date,
                          timeZone
                        )}
                      </strong>
                    </span>
                  ) : null}
                  {parseMoneyAmount(
                    agreement.financial_summary.unallocated_credit
                  ) > 0 ? (
                    <span>
                      Unallocated credit:{" "}
                      <strong className="font-semibold text-success-soft-foreground">
                        {formatMoney(
                          agreement.financial_summary.unallocated_credit,
                          agreement.currency
                        )}
                      </strong>
                    </span>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Breakdown Card */}
          <Card>
            <CardHeader>
              <CardTitle>Fee Breakdown</CardTitle>
              <CardDescription className="text-xs">
                Original fees, concessions, additional charges, and adjustments
                as recorded by the institute
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="divide-y divide-border rounded-xl border border-border bg-surface-subtle px-4">
                <BreakdownRow
                  label="Original Course Fees (Base)"
                  value={formatMoney(agreement.base_amount, agreement.currency)}
                />
                <BreakdownRow
                  label={
                    agreement.discount_type
                      ? `Discount (${formatLabel(agreement.discount_type)}${
                          agreement.discount_value &&
                          parseMoneyAmount(agreement.discount_value) > 0
                            ? ` · ${
                                agreement.discount_type === "percentage"
                                  ? `${agreement.discount_value}%`
                                  : formatMoney(
                                      agreement.discount_value,
                                      agreement.currency
                                    )
                              }`
                            : ""
                        })`
                      : "Discount"
                  }
                  value={
                    parseMoneyAmount(agreement.discount_amount) > 0
                      ? `−${formatMoney(agreement.discount_amount, agreement.currency)}`
                      : formatMoney(agreement.discount_amount, agreement.currency)
                  }
                  valueClass={
                    parseMoneyAmount(agreement.discount_amount) > 0
                      ? "text-success-soft-foreground"
                      : undefined
                  }
                />
                <BreakdownRow
                  label="Scholarship"
                  value={
                    parseMoneyAmount(agreement.scholarship_amount) > 0
                      ? `−${formatMoney(agreement.scholarship_amount, agreement.currency)}`
                      : formatMoney(
                          agreement.scholarship_amount,
                          agreement.currency
                        )
                  }
                  valueClass={
                    parseMoneyAmount(agreement.scholarship_amount) > 0
                      ? "text-success-soft-foreground"
                      : undefined
                  }
                />

                {agreement.additional_charges.length > 0 ? (
                  agreement.additional_charges.map((charge, index) => (
                    <BreakdownRow
                      key={`${charge.name ?? "charge"}-${index}`}
                      label={charge.name || "Additional Charge"}
                      value={`+${formatMoney(charge.amount, agreement.currency)}`}
                    />
                  ))
                ) : (
                  <BreakdownRow label="Additional Charges" value="None" muted />
                )}

                <BreakdownRow
                  label="Final Agreed Fees"
                  value={formatMoney(
                    agreement.agreed_amount,
                    agreement.currency
                  )}
                  strong
                />

                {parseMoneyAmount(agreement.effective_adjustment_amount) !==
                0 ? (
                  <BreakdownRow
                    label="Effective Adjustments (Net)"
                    value={`${
                      parseMoneyAmount(agreement.effective_adjustment_amount) >
                      0
                        ? "+"
                        : ""
                    }${formatMoney(
                      agreement.effective_adjustment_amount,
                      agreement.currency
                    )}`}
                    valueClass={
                      parseMoneyAmount(agreement.effective_adjustment_amount) <
                      0
                        ? "text-success-soft-foreground"
                        : "text-warning-soft-foreground"
                    }
                  />
                ) : null}

                <BreakdownRow
                  label="Effective Fee Amount"
                  value={formatMoney(
                    agreement.effective_amount,
                    agreement.currency
                  )}
                  strong
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href={`/fees/payments?agreement=${encodeURIComponent(agreement.id)}`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <CreditCardIcon className="size-3.5" aria-hidden="true" />
                  <span>View Payments</span>
                </Link>
                <Link
                  href={`/fees/adjustments?agreement=${encodeURIComponent(agreement.id)}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <RotateCcwIcon className="size-3.5" aria-hidden="true" />
                  <span>Adjustments &amp; Refunds</span>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Installment Schedule for this Agreement */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-8 items-center justify-center rounded-lg bg-info-soft text-info-soft-foreground"
                  aria-hidden="true"
                >
                  <CalendarClockIcon className="size-4" />
                </div>
                <div>
                  <CardTitle>Installment Schedule</CardTitle>
                  <CardDescription className="text-xs">
                    {activeInstallments.length} active{" "}
                    {activeInstallments.length === 1
                      ? "installment"
                      : "installments"}
                    {supersededInstallments.length > 0
                      ? ` · ${supersededInstallments.length} superseded`
                      : ""}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeInstallments.length === 0 ? (
                <DashboardSectionEmpty
                  icon={CalendarClockIcon}
                  tone="info"
                  title="No active installments"
                  description="There are no active installments listed on this fee agreement."
                />
              ) : (
                <div className="space-y-2.5">
                  {activeInstallments.map((inst) => (
                    <div
                      key={inst.id}
                      className={cn(
                        "rounded-xl border p-3.5",
                        inst.payment_status !== "paid" &&
                          inst.due_status === "overdue"
                          ? "border-error/25 bg-error-soft/30"
                          : "border-border bg-surface-subtle"
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground tabular-nums">
                            #{inst.installment_number}
                            {inst.name ? ` · ${inst.name}` : ""}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            Due{" "}
                            {formatInstituteDate(inst.due_date, timeZone) ??
                              inst.due_date}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <InstallmentDueStatusBadge
                            dueStatus={inst.due_status}
                            paymentStatus={inst.payment_status}
                          />
                          <InstallmentPaymentStatusBadge
                            status={inst.payment_status}
                          />
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/80 pt-2.5 text-xs">
                        <div>
                          <p className="text-[11px] text-muted-foreground">
                            Amount
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatMoney(inst.amount, agreement.currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">
                            Paid
                          </p>
                          <p className="font-semibold text-success-soft-foreground tabular-nums">
                            {formatMoney(inst.paid_amount, agreement.currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">
                            Remaining
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatMoney(
                              inst.remaining_amount,
                              agreement.currency
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {supersededInstallments.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Superseded Installments (Historical)
                  </p>
                  <div className="space-y-2">
                    {supersededInstallments.map((inst) => (
                      <div
                        key={inst.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-3.5 py-2.5 text-xs opacity-80"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground tabular-nums">
                            #{inst.installment_number}
                            {inst.name ? ` · ${inst.name}` : ""}
                          </p>
                          <p className="text-muted-foreground tabular-nums">
                            Due{" "}
                            {formatInstituteDate(inst.due_date, timeZone) ??
                              inst.due_date}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatMoney(inst.amount, agreement.currency)}
                          </span>
                          <Badge variant="secondary">Superseded</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

function SummaryCell({
  label,
  value,
  valueClass,
}: {
  label: string
  value: string
  valueClass?: string
}) {
  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-3">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-0.5 truncate text-base font-bold text-foreground tabular-nums",
          valueClass
        )}
      >
        {value}
      </p>
    </div>
  )
}

function BreakdownRow({
  label,
  value,
  strong = false,
  muted = false,
  valueClass,
}: {
  label: string
  value: string
  strong?: boolean
  muted?: boolean
  valueClass?: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <span
        className={cn(
          "min-w-0",
          strong
            ? "font-semibold text-foreground"
            : "text-muted-foreground"
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "shrink-0 tabular-nums",
          strong ? "font-bold text-foreground" : "font-medium text-foreground",
          muted && "text-muted-foreground",
          valueClass
        )}
      >
        {value}
      </span>
    </div>
  )
}
