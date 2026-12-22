import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { ResultDetailView } from "@/features/results/components/result-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Result Details — StudentConnect Student Portal",
}

export default async function ExamResultDetailPage({
  params,
}: {
  params: Promise<{ examId: string }>
}) {
  const { examId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Examination Results"
    >
      <ResultDetailView examId={examId} />
    </EntitlementGate>
  )
}
