import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { CompetitiveReviewPageView } from "@/features/results/components/competitive-review-panel"

export const instant = false

export const metadata: Metadata = {
  title: "Answer Review — StudentConnect Student Portal",
}

export default async function ExamResultReviewPage({
  params,
}: {
  params: Promise<{ examId: string; attemptId: string }>
}) {
  const { examId, attemptId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Examination Results"
    >
      <CompetitiveReviewPageView examId={examId} attemptId={attemptId} />
    </EntitlementGate>
  )
}
