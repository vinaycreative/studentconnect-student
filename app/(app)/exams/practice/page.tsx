import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { PracticeTestsView } from "@/features/exams/components/practice-tests-view"

export const instant = false

export const metadata: Metadata = {
  title: "Practice Tests — StudentConnect Student Portal",
}

export default function PracticeTestsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Practice Tests"
    >
      <PracticeTestsView />
    </EntitlementGate>
  )
}
