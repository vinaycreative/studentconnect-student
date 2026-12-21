"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowRightIcon, CalendarClockIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
  InstallmentDueStatusBadge,
  InstallmentPaymentStatusBadge,
} from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import { DEFAULT_FEES_PAGE_LIMIT } from "@/features/fees/api"
import {
  useFeeAgreements,
  useInstallments,
} from "@/features/fees/hooks/use-fees-data"
import type { InstallmentStatusFilter } from "@/features/fees/types"
import {
  formatInstituteDate,
  formatMoney,
  isValidIsoDate,
  mapFeesError,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

const STATUS_OPTIONS: readonly {
  value: InstallmentStatusFilter
  label: string
}[] = [
  { value: "overdue", label: "Overdue" },
  { value: "due_today", label: "Due Today" },
  { value: "upcoming", label: "Upcoming" },
  { value: "partially_paid", label: "Partially Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
] as const

const VALID_STATUS_SET = new Set<string>(STATUS_OPTIONS.map((o) => o.value))

export function InstallmentsView() {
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
        ? (status as InstallmentStatusFilter)
        : undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      limit: DEFAULT_FEES_PAGE_LIMIT,
      offset,
    }),
    [courseId, agreementId, status, fromDate, toDate, offset]
  )

  const query = useInstallments(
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
        subtitle={`Installment schedule and payment progress · Dates in ${timeZone}`}
      />

      <FeeFiltersBar
        idPrefix="installments"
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
        statusLabel="Installment status"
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
              icon={CalendarClockIcon}
              tone="info"
              title="No installments found"
              description={
                hasActiveFilters
                  ? "No installments match your selected filters."
                  : "Installment schedules will appear here once assigned to your fee agreements."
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
                {items.map((inst) => {
                  const isSuperseded = inst.schedule_status === "superseded"
                  const isOverdue =
                    !isSuperseded &&
                    inst.payment_status !== "paid" &&
                    inst.due_status === "overdue"
                  return (
                    <div
                      key={inst.id}
                      className={cn(
                        "rounded-xl border p-3.5",
                        isSuperseded
                          ? "border-dashed border-border bg-muted/40 opacity-85"
                          : isOverdue
                            ? "border-error/25 bg-error-soft/30"
                            : "border-border bg-surface-subtle"
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-foreground tabular-nums">
                              #{inst.installment_number}
                              {inst.name ? ` · ${inst.name}` : ""}
                            </p>
                            {isSuperseded ? (
                              <Badge variant="secondary">Superseded</Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                            {inst.fee_agreement.course?.name ?? "Course"} · Due{" "}
                            {formatInstituteDate(inst.due_date, timeZone) ??
                              inst.due_date}
                          </p>
                        </div>

                        {!isSuperseded ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <InstallmentDueStatusBadge
                              dueStatus={inst.due_status}
                              paymentStatus={inst.payment_status}
                            />
                            <InstallmentPaymentStatusBadge
                              status={inst.payment_status}
                            />
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-border/80 pt-2.5">
                        <div className="grid grid-cols-3 gap-4 text-xs sm:gap-6">
                          <div>
                            <p className="text-[11px] text-muted-foreground">
                              Amount
                            </p>
                            <p className="font-semibold text-foreground tabular-nums">
                              {formatMoney(
                                inst.amount,
                                inst.fee_agreement.currency
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted-foreground">
                              Paid
                            </p>
                            <p className="font-semibold text-success-soft-foreground tabular-nums">
                              {formatMoney(
                                inst.paid_amount,
                                inst.fee_agreement.currency
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted-foreground">
                              Remaining
                            </p>
                            <p className="font-semibold text-foreground tabular-nums">
                              {formatMoney(
                                inst.remaining_amount,
                                inst.fee_agreement.currency
                              )}
                            </p>
                          </div>
                        </div>

                        <Link
                          href={`/fees/agreements/${encodeURIComponent(inst.fee_agreement.id)}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>Agreement</span>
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
