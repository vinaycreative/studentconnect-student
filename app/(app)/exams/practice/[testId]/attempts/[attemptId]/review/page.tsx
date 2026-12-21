import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { PracticeReviewView } from "@/features/practice/components/practice-review-view"

export const instant = false

export const metadata: Metadata = {
  title: "Answer Review — StudentConnect Student Portal",
}

export default async function PracticeReviewPage({
  params,
}: {
  params: Promise<{ testId: string; attemptId: string }>
}) {
  const { testId, attemptId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Practice Tests"
    >
      <PracticeReviewView testId={testId} attemptId={attemptId} />
    </EntitlementGate>
  )
}
