import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { AcademicPerformanceView } from "@/features/progress/components/academic-performance-view"

export const instant = false

export const metadata: Metadata = {
  title: "Academic Performance & Progress — StudentConnect Student Portal",
}

export default function ProgressPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Academic Performance"
    >
      <AcademicPerformanceView />
    </EntitlementGate>
  )
}
