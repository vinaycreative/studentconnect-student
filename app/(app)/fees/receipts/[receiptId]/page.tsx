import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { ReceiptDetailView } from "@/features/fees"

export const instant = false

export const metadata: Metadata = {
  title: "Receipt Details — StudentConnect Student Portal",
}

export default async function FeeReceiptDetailPage({
  params,
}: {
  params: Promise<{ receiptId: string }>
}) {
  const { receiptId } = await params
  return (
    <EntitlementGate
      requiredEntitlement="fees.enabled"
      moduleName="Fees & Receipts"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <ReceiptDetailView receiptId={receiptId} />
      </Suspense>
    </EntitlementGate>
  )
}
