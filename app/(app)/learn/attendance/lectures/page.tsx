import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { LectureAttendanceView } from "@/features/attendance"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"

export const instant = false

export const metadata: Metadata = {
  title: "Lecture Attendance — StudentConnect Student Portal",
}

export default function LectureAttendancePage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Attendance"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <LectureAttendanceView />
      </Suspense>
    </EntitlementGate>
  )
}
