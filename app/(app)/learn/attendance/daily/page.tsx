import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { DailyAttendanceView } from "@/features/attendance"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"

export const instant = false

export const metadata: Metadata = {
  title: "Daily Attendance — StudentConnect Student Portal",
}

export default function DailyAttendancePage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Attendance"
    >
      <Suspense fallback={<DashboardSectionSkeleton rows={4} />}>
        <DailyAttendanceView />
      </Suspense>
    </EntitlementGate>
  )
}
