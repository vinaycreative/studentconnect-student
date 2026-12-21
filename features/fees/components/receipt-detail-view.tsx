"use client"

import Link from "next/link"
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  FileTextIcon,
  InfoIcon,
} from "lucide-react"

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
import { ReceiptStatusBadge } from "@/features/fees/components/fee-status-badge"
import { FeesPageHeader } from "@/features/fees/components/fees-page-header"
import { useReceiptDetail } from "@/features/fees/hooks/use-fees-data"
import {
  formatInstituteDate,
  formatInstituteDateTime,
  formatMoney,
  formatPaymentMethod,
  mapFeesError,
  resolveSafeTimeZone,
} from "@/features/fees/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"

export function ReceiptDetailView({ receiptId }: { receiptId: string }) {
  const { activeInstituteId, isTransitioning, institute } =
    useActiveInstituteContext()
  const canQuery = Boolean(activeInstituteId) && !isTransitioning
  const timeZone = resolveSafeTimeZone(institute?.timezone)

  const query = useReceiptDetail(activeInstituteId, receiptId, canQuery)
  const receipt = query.data
  const errorMeta = query.isError ? mapFeesError(query.error) : null

  const snapshot = receipt?.snapshot
  const currency =
    snapshot?.payment?.currency ?? receipt?.fee_agreement.currency ?? null

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/fees/receipts"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Receipts</span>
        </Link>
      </div>

      <FeesPageHeader
        title={
          receipt ? `Receipt ${receipt.receipt_number}` : "Receipt Details"
        }
        subtitle={`Official institute-issued receipt snapshot · Dates in ${timeZone}`}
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
      ) : !receipt ? (
        <Card>
          <CardContent className="pt-4">
            <DashboardSectionEmpty
              icon={FileTextIcon}
              tone="secondary"
              title="Receipt not found"
              description="This receipt does not exist or is not accessible for your student profile."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {receipt.status === "voided" ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-error/25 bg-error-soft/40 px-3.5 py-3 text-xs text-foreground"
            >
              <AlertTriangleIcon
                className="mt-0.5 size-4 shrink-0 text-error-soft-foreground"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                This receipt has been{" "}
                <strong className="font-semibold">voided</strong> by your
                institute and is retained for historical reference only. It is
                no longer valid as proof of active payment.
              </p>
            </div>
          ) : null}

          {/* Official Snapshot Card */}
          <Card>
            <CardHeader className="border-b border-border">
              <div className="flex items-start gap-3">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
                  aria-hidden="true"
                >
                  <FileTextIcon className="size-5" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="font-mono tabular-nums">
                    {receipt.receipt_number}
                  </CardTitle>
                  <CardDescription className="text-xs tabular-nums">
                    Issued{" "}
                    {formatInstituteDateTime(receipt.issued_at, timeZone) ??
                      receipt.issued_at}
                  </CardDescription>
                </div>
              </div>
              <CardAction>
                <ReceiptStatusBadge status={receipt.status} />
              </CardAction>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {/* Amount highlight */}
              <div className="rounded-xl border border-border bg-surface-subtle p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Amount Received
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {formatMoney(
                    snapshot?.payment?.amount ?? receipt.payment.amount,
                    currency
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {formatPaymentMethod(
                    snapshot?.payment?.method ?? receipt.payment.payment_method
                  )}{" "}
                  · Payment date{" "}
                  {formatInstituteDate(
                    snapshot?.payment?.payment_date ??
                      receipt.payment.payment_date,
                    timeZone
                  ) ?? receipt.payment.payment_date}
                </p>
              </div>

              {/* Structured Details */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DetailSection title="Institute & Branch">
                  <DetailRow
                    label="Institute"
                    value={
                      snapshot?.institute?.name ?? institute?.name ?? "—"
                    }
                  />
                  {snapshot?.institute?.code ? (
                    <DetailRow
                      label="Institute Code"
                      value={snapshot.institute.code}
                      mono
                    />
                  ) : null}
                  {snapshot?.branch?.name ? (
                    <DetailRow
                      label="Branch"
                      value={
                        snapshot.branch.code
                          ? `${snapshot.branch.name} (${snapshot.branch.code})`
                          : snapshot.branch.name
                      }
                    />
                  ) : null}
                </DetailSection>

                <DetailSection title="Student & Enrollment">
                  <DetailRow
                    label="Student"
                    value={snapshot?.student?.name ?? "—"}
                  />
                  {snapshot?.student?.code ? (
                    <DetailRow
                      label="Student Code"
                      value={snapshot.student.code}
                      mono
                    />
                  ) : null}
                  <DetailRow
                    label="Course"
                    value={
                      snapshot?.enrollment?.course_name ??
                      receipt.fee_agreement.course?.name ??
                      "—"
                    }
                  />
                  {snapshot?.enrollment?.code ? (
                    <DetailRow
                      label="Enrollment Code"
                      value={snapshot.enrollment.code}
                      mono
                    />
                  ) : null}
                </DetailSection>
              </div>

              <DetailSection title="Payment Record">
                <DetailRow
                  label="Payment Code"
                  value={snapshot?.payment?.code ?? receipt.payment.payment_code}
                  mono
                />
                <DetailRow
                  label="Payment Method"
                  value={formatPaymentMethod(
                    snapshot?.payment?.method ?? receipt.payment.payment_method
                  )}
                />
                <DetailRow
                  label="Payment Date"
                  value={
                    formatInstituteDate(
                      snapshot?.payment?.payment_date ??
                        receipt.payment.payment_date,
                      timeZone
                    ) ?? receipt.payment.payment_date
                  }
                />
                <DetailRow
                  label="Currency"
                  value={currency ?? "—"}
                  mono
                />
              </DetailSection>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <Link
                  href={`/fees/agreements/${encodeURIComponent(receipt.fee_agreement.id)}`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <span>View Fee Agreement</span>
                  <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`/fees/payments?agreement=${encodeURIComponent(receipt.fee_agreement.id)}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <span>View Payment History</span>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Honest download limitation notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            <InfoIcon
              className="mt-0.5 size-4 shrink-0 text-info-soft-foreground"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              This is the official read-only snapshot provided by the Student
              Portal API. Direct PDF or file download is not currently supported
              for student receipts. Please contact your institute office if you
              need an official stamped PDF copy.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function DetailSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface-subtle p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <dl className="space-y-1.5 text-xs">{children}</dl>
    </div>
  )
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={`min-w-0 text-right font-medium text-foreground break-words ${
          mono ? "font-mono tabular-nums" : "tabular-nums"
        }`}
      >
        {value}
      </dd>
    </div>
  )
}
