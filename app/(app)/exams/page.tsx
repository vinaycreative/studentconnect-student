import * as React from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { ExamsListView } from "@/features/exams/components/exams-list-view"

export const instant = false

export const metadata: Metadata = {
  title: "My Examinations — StudentConnect Student Portal",
}

export default function ExamsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Examinations"
    >
      <React.Suspense fallback={null}>
        <ExamsListView />
      </React.Suspense>
    </EntitlementGate>
  )
}
