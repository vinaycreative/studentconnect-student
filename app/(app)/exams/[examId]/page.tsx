import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { ExamDetailView } from "@/features/exams/components/exam-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Examination Details — StudentConnect Student Portal",
}

export default async function ExamDetailPage({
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
      <ExamDetailView examId={examId} />
    </EntitlementGate>
  )
}
