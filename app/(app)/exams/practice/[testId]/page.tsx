import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { PracticeDetailView } from "@/features/practice/components/practice-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Practice Test Details — StudentConnect Student Portal",
}

export default async function PracticeTestDetailPage({
  params,
}: {
  params: Promise<{ testId: string }>
}) {
  const { testId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Practice Tests"
    >
      <PracticeDetailView testId={testId} />
    </EntitlementGate>
  )
}
