"use client"

import { WalletIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { DashboardSectionUnavailable } from "@/features/dashboard/components/section-state"
import type { StudentContextEnrollment } from "@/features/institutes/types"

type FeeOverviewCardProps = {
  feesEnabled: boolean
  enrollments: StudentContextEnrollment[]
}

export function FeeOverviewCard({
  feesEnabled,
  enrollments,
}: FeeOverviewCardProps) {
  const courseNames = enrollments
    .map((enrollment) => enrollment.course?.name)
    .filter((name): name is string => Boolean(name))

  return (
    <Card aria-labelledby="fee-overview-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground"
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
        <CardAction>
          <Badge variant={feesEnabled ? "warning" : "secondary"}>
            {feesEnabled ? "API pending" : "Unavailable"}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {!feesEnabled ? (
          <DashboardSectionUnavailable
            reason="disabled"
            title="Fees module not enabled"
            description="Fees & Billing is not currently enabled for this institute."
          />
        ) : (
          <>
            <DashboardSectionUnavailable
              reason="pending_api"
              icon={WalletIcon}
              title="Student fee API not available yet"
              description="Outstanding balance, upcoming installments, due dates, and overdue status will appear per course once student fee endpoints are launched."
            />
            {courseNames.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5 px-0.5 text-[11px] text-muted-foreground">
                <span>Linked courses:</span>
                {courseNames.map((name, index) => (
                  <Badge
                    key={`${name}-${index}`}
                    variant="outline"
                    className="px-2 py-0.5 text-[10px] font-medium"
                  >
                    {name}
                  </Badge>
                ))}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
