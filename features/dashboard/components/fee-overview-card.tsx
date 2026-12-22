"use client"

import Link from "next/link"
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalendarIcon,
  WalletIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import type {
  DashboardEnrollment,
  DashboardInstallment,
  StudentFeeSummary,
} from "@/features/dashboard/types"
import {
  DASHBOARD_INSTALLMENTS_PREVIEW,
  formatInstituteDate,
  formatMoney,
  parseMoneyAmount,
} from "@/features/dashboard/utils"
import { cn } from "@/lib/utils"

type FeeOverviewCardProps = {
  timeZone: string
  isLoading: boolean
  summary?: StudentFeeSummary
  enrollments: DashboardEnrollment[]
}

export function FeeOverviewCard({
  timeZone,
  isLoading,
  summary,
  enrollments,
}: FeeOverviewCardProps) {
  const courseNameById = new Map<string, string>()
  for (const enrollment of enrollments) {
    if (enrollment.course?.id && enrollment.course?.name) {
      courseNameById.set(enrollment.course.id, enrollment.course.name)
    }
  }

  const overdueAmount = parseMoneyAmount(summary?.overdue_amount)
  const outstandingAmount = parseMoneyAmount(summary?.outstanding_balance)
  const hasOverdue = overdueAmount > 0
  const isSettled =
    summary !== undefined &&
    summary.agreement_count > 0 &&
    outstandingAmount <= 0 &&
    !hasOverdue
  const isMultiCurrency = summary?.currency === "MULTI"
  const nextDueLabel = formatInstituteDate(summary?.next_due_date, timeZone)
  const overdueInstallments = summary?.overdue_installments ?? []
  const upcomingInstallments = (summary?.upcoming_installments ?? []).slice(
    0,
    DASHBOARD_INSTALLMENTS_PREVIEW
  )

  return (
    <Card role="region" aria-labelledby="fee-overview-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              hasOverdue
                ? "bg-error-soft text-error-soft-foreground"
                : isSettled
                  ? "bg-success-soft text-success-soft-foreground"
                  : "bg-warning-soft text-warning-soft-foreground"
            )}
            aria-hidden="true"
          >
            <WalletIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="fee-overview-title">Fee Overview</CardTitle>
            <CardDescription className="text-xs">
              Balances, installments &amp; due dates
            </CardDescription>
          </div>
        </div>
        {!isLoading && summary && summary.agreement_count > 0 ? (
          <CardAction>
            <Badge
              variant={
                hasOverdue ? "error" : isSettled ? "success" : "warning"
              }
            >
              {hasOverdue ? "Overdue" : isSettled ? "Paid" : "Due"}
            </Badge>
          </CardAction>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-3.5">
        {isLoading ? (
          <DashboardSectionSkeleton rows={2} />
        ) : !summary || summary.agreement_count === 0 ? (
          <DashboardSectionEmpty
            icon={WalletIcon}
            tone="secondary"
            title="No fee agreements found"
            description="Fee balances and installment schedules will appear here once an agreement is assigned."
          />
        ) : (
          <>
            {/* Outstanding Balance highlight */}
            <div className="rounded-xl border border-border bg-surface-subtle p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Outstanding Balance
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    {formatMoney(summary.outstanding_balance, summary.currency)}
                  </p>
                </div>
                {nextDueLabel ? (
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-muted-foreground">
                      Next due
                    </p>
                    <p className="text-xs font-semibold text-foreground tabular-nums">
                      {nextDueLabel}
                    </p>
                  </div>
                ) : null}
              </div>

              {isMultiCurrency ? (
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Totals span multiple currencies across your enrollments.
                </p>
              ) : null}

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/80 pt-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Effective</p>
                  <p className="truncate text-xs font-semibold text-foreground tabular-nums">
                    {formatMoney(summary.effective_amount, summary.currency)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Paid</p>
                  <p className="truncate text-xs font-semibold text-success-soft-foreground tabular-nums">
                    {formatMoney(summary.paid_amount, summary.currency)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Overdue</p>
                  <p
                    className={cn(
                      "truncate text-xs font-semibold tabular-nums",
                      hasOverdue
                        ? "text-error-soft-foreground"
                        : "text-foreground"
                    )}
                  >
                    {formatMoney(summary.overdue_amount, summary.currency)}
                  </p>
                </div>
              </div>
            </div>

            {/* Overdue installments */}
            {overdueInstallments.length > 0 ? (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-error-soft-foreground">
                  <AlertTriangleIcon
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Overdue Installments ({overdueInstallments.length})
                  </span>
                </p>
                <ul className="space-y-1.5">
                  {overdueInstallments.map((inst) => (
                    <InstallmentRow
                      key={inst.installment_id}
                      installment={inst}
                      currency={summary.currency}
                      timeZone={timeZone}
                      courseName={
                        inst.course_id
                          ? courseNameById.get(inst.course_id)
                          : undefined
                      }
                      overdue
                    />
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Upcoming installments */}
            {upcomingInstallments.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Upcoming Installments
                </p>
                <ul className="space-y-1.5">
                  {upcomingInstallments.map((inst) => (
                    <InstallmentRow
                      key={inst.installment_id}
                      installment={inst}
                      currency={summary.currency}
                      timeZone={timeZone}
                      courseName={
                        inst.course_id
                          ? courseNameById.get(inst.course_id)
                          : undefined
                      }
                    />
                  ))}
                </ul>
              </div>
            ) : null}

            {overdueInstallments.length === 0 &&
            upcomingInstallments.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No upcoming or overdue installments right now.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/fees/installments"
                  className="font-medium text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Installments
                </Link>
                <Link
                  href="/fees/payments"
                  className="font-medium text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Payments
                </Link>
                <Link
                  href="/fees/receipts"
                  className="font-medium text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Receipts
                </Link>
              </div>
              <Link
                href="/fees"
                className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>View details</span>
                <ArrowRightIcon className="size-3" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function InstallmentRow({
  installment,
  currency,
  timeZone,
  courseName,
  overdue = false,
}: {
  installment: DashboardInstallment
  currency: string | null
  timeZone: string
  courseName?: string
  overdue?: boolean
}) {
  const dueLabel = formatInstituteDate(installment.due_date, timeZone)

  return (
    <li>
      <Link
        href={`/fees/agreements/${encodeURIComponent(installment.agreement_id)}`}
        className={cn(
          "flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 transition-colors outline-none hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-ring",
          overdue
            ? "border-error/25 bg-error-soft/40 hover:bg-error-soft/60"
            : "border-border bg-surface-subtle hover:bg-card"
        )}
      >
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1 text-xs font-medium text-foreground tabular-nums">
            <CalendarIcon
              className={cn(
                "size-3 shrink-0",
                overdue ? "text-error-soft-foreground" : "text-muted-foreground"
              )}
              aria-hidden="true"
            />
            <span>{dueLabel ?? installment.due_date}</span>
          </p>
          {courseName ? (
            <p className="truncate text-[11px] text-muted-foreground">
              {courseName}
            </p>
          ) : null}
        </div>
        <span
          className={cn(
            "shrink-0 text-xs font-semibold tabular-nums",
            overdue ? "text-error-soft-foreground" : "text-foreground"
          )}
        >
          {formatMoney(installment.amount, currency)}
        </span>
      </Link>
    </li>
  )
}
