"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowRightIcon, InfoIcon, RotateCcwIcon } from "lucide-react"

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
import { AdjustmentDirectionBadge } from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import { DEFAULT_FEES_PAGE_LIMIT } from "@/features/fees/api"
import {
  useAdjustments,
  useFeeAgreements,
  useRefunds,
} from "@/features/fees/hooks/use-fees-data"
import {
  buildCurrencyByAgreementMap,
  formatInstituteDate,
  formatLabel,
  formatMoney,
  formatPaymentMethod,
  getAdjustmentDirectionMeta,
  isValidIsoDate,
  mapFeesError,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

type TabId = "adjustments" | "refunds"

export function AdjustmentsRefundsView() {
  const searchParams = useSearchParams()
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()

  const initialTab =
    searchParams.get("tab") === "refunds" ? "refunds" : "adjustments"
  const initialCourse = searchParams.get("course") ?? ""
  const initialAgreement = searchParams.get("agreement") ?? ""
  const initialFrom = searchParams.get("from_date") ?? ""
  const initialTo = searchParams.get("to_date") ?? ""

  const [activeTab, setActiveTab] = React.useState<TabId>(initialTab)
  const [courseId, setCourseId] = React.useState(initialCourse)
  const [agreementId, setAgreementId] = React.useState(initialAgreement)
  const [fromDate, setFromDate] = React.useState(
    isValidIsoDate(initialFrom) ? initialFrom : ""
  )
  const [toDate, setToDate] = React.useState(
    isValidIsoDate(initialTo) ? initialTo : ""
  )
  const [adjustmentsOffset, setAdjustmentsOffset] = React.useState(0)
  const [refundsOffset, setRefundsOffset] = React.useState(0)

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const hasInvalidRange = Boolean(fromDate && toDate && fromDate > toDate)

  const agreementsQuery = useFeeAgreements(
    activeInstituteId,
    { limit: 50, offset: 0 },
    canQuery
  )
  const agreements = React.useMemo(
    () => agreementsQuery.data?.items ?? [],
    [agreementsQuery.data]
  )
  const currencyByAgreementId = React.useMemo(
    () => buildCurrencyByAgreementMap(agreements),
    [agreements]
  )

  const baseFilters = React.useMemo(
    () => ({
      course_id: courseId || undefined,
      fee_agreement_id: agreementId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      limit: DEFAULT_FEES_PAGE_LIMIT,
    }),
    [courseId, agreementId, fromDate, toDate]
  )

  const adjustmentsQuery = useAdjustments(
    activeInstituteId,
    { ...baseFilters, offset: adjustmentsOffset },
    canQuery && !hasInvalidRange && activeTab === "adjustments"
  )

  const refundsQuery = useRefunds(
    activeInstituteId,
    { ...baseFilters, offset: refundsOffset },
    canQuery && !hasInvalidRange && activeTab === "refunds"
  )

  const hasActiveFilters = Boolean(courseId || agreementId || fromDate || toDate)

  const handleClear = () => {
    setCourseId("")
    setAgreementId("")
    setFromDate("")
    setToDate("")
    setAdjustmentsOffset(0)
    setRefundsOffset(0)
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeesPageHeader
        subtitle={`Student-visible fee adjustments and refunds linked to your agreements · Dates in ${timeZone}`}
      />

      {/* Section Switcher */}
      <div
        role="tablist"
        aria-label="Adjustments and refunds"
        className="inline-flex rounded-xl border border-border bg-surface-subtle p-1"
      >
        {(
          [
            { id: "adjustments", label: "Adjustments" },
            { id: "refunds", label: "Refunds" },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "min-h-9 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                selected
                  ? "bg-card text-primary shadow-xs dark:shadow-none"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <FeeFiltersBar
        idPrefix={`fees-${activeTab}`}
        agreements={agreements}
        courseId={courseId}
        onCourseChange={(value) => {
          setCourseId(value)
          setAgreementId("")
          setAdjustmentsOffset(0)
          setRefundsOffset(0)
        }}
        agreementId={agreementId}
        onAgreementChange={(value) => {
          setAgreementId(value)
          setAdjustmentsOffset(0)
          setRefundsOffset(0)
        }}
        fromDate={fromDate}
        onFromDateChange={(value) => {
          setFromDate(value)
          setAdjustmentsOffset(0)
          setRefundsOffset(0)
        }}
        toDate={toDate}
        onToDateChange={(value) => {
          setToDate(value)
          setAdjustmentsOffset(0)
          setRefundsOffset(0)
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
          Adjustments and refunds are recorded strictly by institute staff and
          displayed read-only here. Internal administrative notes are excluded.
        </p>
      </div>

      {activeTab === "adjustments" ? (
        <AdjustmentsListCard
          query={adjustmentsQuery}
          timeZone={timeZone}
          currencyByAgreementId={currencyByAgreementId}
          hasActiveFilters={hasActiveFilters}
          onClear={handleClear}
          onPageChange={setAdjustmentsOffset}
        />
      ) : (
        <RefundsListCard
          query={refundsQuery}
          timeZone={timeZone}
          currencyByAgreementId={currencyByAgreementId}
          hasActiveFilters={hasActiveFilters}
          onClear={handleClear}
          onPageChange={setRefundsOffset}
        />
      )}
    </div>
  )
}

function AdjustmentsListCard({
  query,
  timeZone,
  currencyByAgreementId,
  hasActiveFilters,
  onClear,
  onPageChange,
}: {
  query: ReturnType<typeof useAdjustments>
  timeZone: string
  currencyByAgreementId: Map<string, string>
  hasActiveFilters: boolean
  onClear: () => void
  onPageChange: (offset: number) => void
}) {
  const items = query.data?.items ?? []
  const pagination = query.data?.pagination
  const errorMeta = query.isError ? mapFeesError(query.error) : null

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        {query.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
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
            icon={RotateCcwIcon}
            tone="secondary"
            title="No fee adjustments found"
            description={
              hasActiveFilters
                ? "No adjustments match your selected filters."
                : "There are no student-visible fee adjustments recorded for your enrollments."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClear}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="space-y-2.5">
              {items.map((adj) => {
                const currency =
                  currencyByAgreementId.get(adj.fee_agreement.id) ?? null
                const directionMeta = getAdjustmentDirectionMeta(adj.direction)
                return (
                  <div
                    key={adj.id}
                    className="rounded-xl border border-border bg-surface-subtle p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            {formatLabel(adj.adjustment_type)}
                          </p>
                          <AdjustmentDirectionBadge direction={adj.direction} />
                          {adj.reverses_adjustment_id ? (
                            <Badge variant="outline">Reversal</Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {adj.fee_agreement.course?.name ?? "Course"} ·
                          Effective{" "}
                          {formatInstituteDate(adj.effective_date, timeZone) ??
                            adj.effective_date}
                        </p>
                      </div>
                      <p
                        className={cn(
                          "text-base font-bold tabular-nums",
                          directionMeta.variant === "success"
                            ? "text-success-soft-foreground"
                            : directionMeta.variant === "warning"
                              ? "text-warning-soft-foreground"
                              : "text-foreground"
                        )}
                      >
                        {directionMeta.sign}
                        {formatMoney(adj.amount, currency)}
                      </p>
                    </div>
                    <div className="mt-2.5 flex justify-end border-t border-border/80 pt-2">
                      <Link
                        href={`/fees/agreements/${encodeURIComponent(adj.fee_agreement.id)}`}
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
                onPageChange={onPageChange}
              />
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function RefundsListCard({
  query,
  timeZone,
  currencyByAgreementId,
  hasActiveFilters,
  onClear,
  onPageChange,
}: {
  query: ReturnType<typeof useRefunds>
  timeZone: string
  currencyByAgreementId: Map<string, string>
  hasActiveFilters: boolean
  onClear: () => void
  onPageChange: (offset: number) => void
}) {
  const items = query.data?.items ?? []
  const pagination = query.data?.pagination
  const errorMeta = query.isError ? mapFeesError(query.error) : null

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        {query.isLoading ? (
          <DashboardSectionSkeleton rows={3} />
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
            icon={RotateCcwIcon}
            tone="secondary"
            title="No refunds found"
            description={
              hasActiveFilters
                ? "No refunds match your selected filters."
                : "There are no refund records associated with your enrollments."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClear}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="space-y-2.5">
              {items.map((refund) => {
                const currency =
                  currencyByAgreementId.get(refund.fee_agreement.id) ?? null
                return (
                  <div
                    key={refund.id}
                    className="rounded-xl border border-border bg-surface-subtle p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                            {refund.refund_code}
                          </span>
                          <Badge variant="info">
                            {formatPaymentMethod(refund.refund_method)}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {refund.fee_agreement.course?.name ?? "Course"} ·{" "}
                          {formatInstituteDate(refund.refund_date, timeZone) ??
                            refund.refund_date}
                        </p>
                      </div>
                      <p className="text-base font-bold text-foreground tabular-nums">
                        {formatMoney(refund.amount, currency)}
                      </p>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2">
                      {refund.payment_id ? (
                        <Link
                          href={`/fees/payments?agreement=${encodeURIComponent(refund.fee_agreement.id)}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>Related Payments</span>
                        </Link>
                      ) : (
                        <span />
                      )}
                      <Link
                        href={`/fees/agreements/${encodeURIComponent(refund.fee_agreement.id)}`}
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
                onPageChange={onPageChange}
              />
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
