"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowRightIcon, FileTextIcon, InfoIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import {
  DashboardSectionEmpty,
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { FeePaginationBar } from "@/features/fees/components/fee-pagination"
import { ReceiptStatusBadge } from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import { DEFAULT_FEES_PAGE_LIMIT } from "@/features/fees/api"
import { useReceipts } from "@/features/fees/hooks/use-fees-data"
import {
  formatInstituteDate,
  formatInstituteDateTime,
  formatMoney,
  formatPaymentMethod,
  mapFeesError,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import { cn } from "@/lib/utils"

export function ReceiptsView() {
  const searchParams = useSearchParams()
  const highlightedReceiptNumber = searchParams.get("receipt_number") ?? ""
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const [offset, setOffset] = React.useState(0)

  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  const query = useReceipts(
    activeInstituteId,
    { limit: DEFAULT_FEES_PAGE_LIMIT, offset },
    canQuery
  )

  const items = query.data?.items ?? []
  const pagination = query.data?.pagination
  const errorMeta = query.isError ? mapFeesError(query.error) : null

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeesPageHeader
        subtitle={`Official backend-issued and voided receipt snapshots · Dates in ${timeZone}`}
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
        <InfoIcon
          className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          Select any receipt to inspect its official institute-issued snapshot.
          PDF file downloads are not currently available through the Student
          Portal API.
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
              icon={FileTextIcon}
              tone="info"
              title="No receipts available"
              description="Official receipts will appear here once issued by your institute for recorded payments."
            />
          ) : (
            <>
              <div className="space-y-2.5">
                {items.map((receipt) => {
                  const isHighlighted =
                    Boolean(highlightedReceiptNumber) &&
                    receipt.receipt_number === highlightedReceiptNumber
                  const isVoided = receipt.status === "voided"
                  return (
                    <Link
                      key={receipt.id}
                      href={`/fees/receipts/${encodeURIComponent(receipt.id)}`}
                      className={cn(
                        "group flex flex-col gap-3 rounded-xl border p-3.5 transition-colors outline-none hover:border-primary/35 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between",
                        isHighlighted
                          ? "border-primary bg-primary-soft/40"
                          : isVoided
                            ? "border-error/25 bg-error-soft/20"
                            : "border-border bg-surface-subtle"
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-foreground tabular-nums group-hover:text-primary">
                            {receipt.receipt_number}
                          </span>
                          <ReceiptStatusBadge status={receipt.status} />
                        </div>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {receipt.fee_agreement.course?.name ?? "Course"} ·
                          Issued{" "}
                          {formatInstituteDateTime(
                            receipt.issued_at,
                            timeZone
                          ) ?? receipt.issued_at}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="text-base font-bold text-foreground tabular-nums">
                            {formatMoney(
                              receipt.payment.amount,
                              receipt.fee_agreement.currency
                            )}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {formatPaymentMethod(receipt.payment.payment_method)}{" "}
                            ·{" "}
                            {formatInstituteDate(
                              receipt.payment.payment_date,
                              timeZone
                            ) ?? receipt.payment.payment_date}
                          </p>
                        </div>
                        <ArrowRightIcon
                          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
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
