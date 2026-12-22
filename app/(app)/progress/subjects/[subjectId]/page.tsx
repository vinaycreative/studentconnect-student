import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { SubjectPerformanceView } from "@/features/progress/components/subject-performance-view"

export const instant = false

export const metadata: Metadata = {
  title: "Subject Performance — StudentConnect Student Portal",
}

export default async function SubjectPerformancePage({
  params,
}: {
  params: Promise<{ subjectId: string }>
}) {
  const { subjectId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Subject Performance"
    >
      <SubjectPerformanceView subjectId={subjectId} />
    </EntitlementGate>
  )
}
