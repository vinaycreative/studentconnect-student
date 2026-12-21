import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { PaymentsView } from "@/features/fees"

export const instant = false

export const metadata: Metadata = {
  title: "Payment History — StudentConnect Student Portal",
}

export default function FeePaymentsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="fees.enabled"
      moduleName="Fees & Receipts"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <PaymentsView />
      </Suspense>
    </EntitlementGate>
  )
}
