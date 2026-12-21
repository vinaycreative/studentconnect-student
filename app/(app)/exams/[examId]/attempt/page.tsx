import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { ExamAttemptWorkspace } from "@/features/exams/components/exam-attempt-workspace"

export const instant = false

export const metadata: Metadata = {
  title: "Examination Attempt — StudentConnect Student Portal",
}

export default async function ExamAttemptPage({
  params,
}: {
  params: Promise<{ examId: string }>
}) {
  const { examId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Examinations"
    >
      <ExamAttemptWorkspace examId={examId} />
    </EntitlementGate>
  )
}
