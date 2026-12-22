import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { ResultsListView } from "@/features/results/components/results-list-view"

export const instant = false

export const metadata: Metadata = {
  title: "Examination Results — StudentConnect Student Portal",
}

export default function ExamResultsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Examination Results"
    >
      <ResultsListView />
    </EntitlementGate>
  )
}
