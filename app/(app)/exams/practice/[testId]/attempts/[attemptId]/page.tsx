import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { PracticeAttemptWorkspace } from "@/features/practice/components/practice-attempt-workspace"

export const instant = false

export const metadata: Metadata = {
  title: "Practice Attempt — StudentConnect Student Portal",
}

export default async function PracticeAttemptPage({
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
      <PracticeAttemptWorkspace testId={testId} attemptId={attemptId} />
    </EntitlementGate>
  )
}
