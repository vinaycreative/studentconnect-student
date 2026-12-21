import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { LectureScheduleView } from "@/features/learn"

export const instant = false

export const metadata: Metadata = {
  title: "Lecture Schedule — StudentConnect Student Portal",
}

export default function LectureSchedulePage() {
  return (
    <EntitlementGate requiredEntitlement="academic.enabled" moduleName="Learn">
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <LectureScheduleView />
      </Suspense>
    </EntitlementGate>
  )
}
