import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { Card, CardContent } from "@/components/ui/card"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { AssignmentsListView } from "@/features/assignments"

export const instant = false

export const metadata: Metadata = {
  title: "Assignments — StudentConnect Student Portal",
}

export default function AssignmentsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Assignments"
    >
      <Suspense
        fallback={
          <Card>
            <CardContent className="pt-4">
              <DashboardSectionSkeleton rows={4} />
            </CardContent>
          </Card>
        }
      >
        <AssignmentsListView />
      </Suspense>
    </EntitlementGate>
  )
}
