import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { FeeAgreementDetailView } from "@/features/fees"

export const instant = false

export const metadata: Metadata = {
  title: "Fee Agreement — StudentConnect Student Portal",
}

export default async function FeeAgreementDetailPage({
  params,
}: {
  params: Promise<{ agreementId: string }>
}) {
  const { agreementId } = await params
  return (
    <EntitlementGate
      requiredEntitlement="fees.enabled"
      moduleName="Fees & Receipts"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <FeeAgreementDetailView agreementId={agreementId} />
      </Suspense>
    </EntitlementGate>
  )
}
