import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { FeesOverviewView } from "@/features/fees"

export const instant = false

export const metadata: Metadata = {
  title: "Fees & Receipts — StudentConnect Student Portal",
}

export default function FeesOverviewPage() {
  return (
    <EntitlementGate
      requiredEntitlement="fees.enabled"
      moduleName="Fees & Receipts"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <FeesOverviewView />
      </Suspense>
    </EntitlementGate>
  )
}
