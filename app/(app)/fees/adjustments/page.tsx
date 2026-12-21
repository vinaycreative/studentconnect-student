import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { AdjustmentsRefundsView } from "@/features/fees"

export const instant = false

export const metadata: Metadata = {
  title: "Adjustments & Refunds — StudentConnect Student Portal",
}

export default function FeeAdjustmentsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="fees.enabled"
      moduleName="Fees & Receipts"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <AdjustmentsRefundsView />
      </Suspense>
    </EntitlementGate>
  )
}
