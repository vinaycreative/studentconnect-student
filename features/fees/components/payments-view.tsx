"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowRightIcon,
  CreditCardIcon,
  FileTextIcon,
  InfoIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { FeeFiltersBar } from "@/features/fees/components/fee-filters-bar"
import { FeePaginationBar } from "@/features/fees/components/fee-pagination"
import {
  PaymentStatusBadge,
  ReceiptStatusBadge,
} from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import { DEFAULT_FEES_PAGE_LIMIT } from "@/features/fees/api"
import {
  useFeeAgreements,
  usePayments,
} from "@/features/fees/hooks/use-fees-data"
import type { PaymentStatusFilter } from "@/features/fees/types"
import {
  formatInstituteDate,
  formatLabel,
  formatMoney,
  formatPaymentMethod,
  isValidIsoDate,
  mapFeesError,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"

const STATUS_OPTIONS: readonly {
  value: PaymentStatusFilter
  label: string
}[] = [
  { value: "recorded", label: "Recorded" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "voided", label: "Voided" },
] as const

const VALID_STATUS_SET = new Set<string>(STATUS_OPTIONS.map((o) => o.value))

export function PaymentsView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const initialCourse = searchParams.get("course") ?? ""
  const initialAgreement = searchParams.get("agreement") ?? ""
  const initialStatus = searchParams.get("status") ?? ""
  const initialFrom = searchParams.get("from_date") ?? ""
  const initialTo = searchParams.get("to_date") ?? ""

  const [courseId, setCourseId] = React.useState(initialCourse)
  const [agreementId, setAgreementId] = React.useState(initialAgreement)
  const [status, setStatus] = React.useState(
    VALID_STATUS_SET.has(initialStatus) ? initialStatus : ""
  )
  const [fromDate, setFromDate] = React.useState(
    isValidIsoDate(initialFrom) ? initialFrom : ""
  )
  const [toDate, setToDate] = React.useState(
    isValidIsoDate(initialTo) ? initialTo : ""
  )
  const [offset, setOffset] = React.useState(0)

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const hasInvalidRange = Boolean(fromDate && toDate && fromDate > toDate)

  const agreementsQuery = useFeeAgreements(
    activeInstituteId,
    { limit: 50, offset: 0 },
    canQuery
  )
  const agreements = agreementsQuery.data?.items ?? []

  const filters = React.useMemo(
    () => ({
      course_id: courseId || undefined,
      fee_agreement_id: agreementId || undefined,
      status: VALID_STATUS_SET.has(status)
        ? (status as PaymentStatusFilter)
        : undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      limit: DEFAULT_FEES_PAGE_LIMIT,
      offset,
    }),
    [courseId, agreementId, status, fromDate, toDate, offset]
  )

  const query = usePayments(
    activeInstituteId,
    filters,
    canQuery && !hasInvalidRange
  )

  const items = query.data?.items ?? []
  const pagination = query.data?.pagination
  const errorMeta = query.isError ? mapFeesError(query.error) : null
  const hasActiveFilters = Boolean(
    courseId || agreementId || status || fromDate || toDate
  )

  const handleClear = () => {
    setCourseId("")
    setAgreementId("")
    setStatus("")
    setFromDate("")
    setToDate("")
    setOffset(0)
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeesPageHeader
        subtitle={`Recorded, pending, failed, and voided payment entries · Dates in ${timeZone}`}
      />

      <FeeFiltersBar
        idPrefix="payments"
        agreements={agreements}
        courseId={courseId}
        onCourseChange={(value) => {
          setCourseId(value)
          setAgreementId("")
          setOffset(0)
        }}
        agreementId={agreementId}
        onAgreementChange={(value) => {
          setAgreementId(value)
          setOffset(0)
        }}
        status={status}
        statusLabel="Payment status"
        statusOptions={STATUS_OPTIONS}
        onStatusChange={(value) => {
          setStatus(value)
          setOffset(0)
        }}
        fromDate={fromDate}
        onFromDateChange={(value) => {
          setFromDate(value)
          setOffset(0)
        }}
        toDate={toDate}
        onToDateChange={(value) => {
          setToDate(value)
          setOffset(0)
        }}
        onClear={handleClear}
        hasActiveFilters={hasActiveFilters}
        hasInvalidRange={hasInvalidRange}
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
        <InfoIcon
          className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          For security, payment records display your official payment code.
          External bank or gateway transaction references are not exposed in the
          Student Portal.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-4">
          {query.isLoading ? (
            <DashboardSectionSkeleton rows={4} />
          ) : errorMeta ? (
            <DashboardSectionError
              title={errorMeta.title}
              message={errorMeta.message}
              retryable={errorMeta.retryable}
              onRetry={() => void query.refetch()}
              isRetrying={query.isFetching}
            />
          ) : items.length === 0 ? (
            <DashboardSectionEmpty
              icon={CreditCardIcon}
              tone="info"
              title="No payments found"
              description={
                hasActiveFilters
                  ? "No payment records match your selected filters."
                  : "Payments recorded by your institute will appear here."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClear}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="space-y-2.5">
                {items.map((payment) => (
                  <div
                    key={payment.id}
                    className="rounded-xl border border-border bg-surface-subtle p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-foreground tabular-nums">
                            {formatMoney(
                              payment.amount,
                              payment.fee_agreement.currency
                            )}
                          </span>
                          <PaymentStatusBadge status={payment.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {payment.fee_agreement.course?.name ?? "Course"} ·{" "}
                          {formatInstituteDate(payment.payment_date, timeZone) ??
                            payment.payment_date}
                        </p>
                      </div>

                      <div className="text-right text-xs">
                        <p className="font-medium text-foreground">
                          {formatPaymentMethod(payment.payment_method)}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {payment.payment_code}
                        </p>
                      </div>
                    </div>

                    {payment.allocations.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/80 pt-2.5 text-[11px] text-muted-foreground">
                        {payment.allocations.map((allocation) => (
                          <span
                            key={allocation.id}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 tabular-nums"
                          >
                            <span>{formatLabel(allocation.entry_type)}:</span>
                            <strong className="font-semibold text-foreground">
                              {formatMoney(
                                allocation.amount,
                                payment.fee_agreement.currency
                              )}
                            </strong>
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-xs">
                      {payment.receipt ? (
                        <Link
                          href={`/fees/receipts?receipt_number=${encodeURIComponent(payment.receipt.receipt_number)}`}
                          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <FileTextIcon
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <span className="font-mono tabular-nums">
                            {payment.receipt.receipt_number}
                          </span>
                          <ReceiptStatusBadge status={payment.receipt.status} />
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">
                          No receipt issued
                        </span>
                      )}

                      <Link
                        href={`/fees/agreements/${encodeURIComponent(payment.fee_agreement.id)}`}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span>Agreement</span>
                        <ArrowRightIcon
                          className="size-3"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {pagination ? (
                <FeePaginationBar
                  pagination={pagination}
                  itemCount={items.length}
                  isFetching={query.isFetching}
                  onPageChange={setOffset}
                />
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
