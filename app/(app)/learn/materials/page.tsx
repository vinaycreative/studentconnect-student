import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { Card, CardContent } from "@/components/ui/card"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { MaterialsLibraryView } from "@/features/materials"

export const instant = false

export const metadata: Metadata = {
  title: "Academic Materials — StudentConnect Student Portal",
}

export default function MaterialsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Academic Materials"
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
        <MaterialsLibraryView />
      </Suspense>
    </EntitlementGate>
  )
}
