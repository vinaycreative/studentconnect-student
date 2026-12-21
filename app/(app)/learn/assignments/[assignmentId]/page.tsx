import { Suspense } from "react"
import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { Card, CardContent } from "@/components/ui/card"
import { DashboardSectionSkeleton } from "@/features/dashboard/components/section-state"
import { AssignmentDetailView } from "@/features/assignments"

export const instant = false

export const metadata: Metadata = {
  title: "Assignment Details — StudentConnect Student Portal",
}

export default async function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ assignmentId: string }>
}) {
  const { assignmentId } = await params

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
        <AssignmentDetailView assignmentId={assignmentId} />
      </Suspense>
    </EntitlementGate>
  )
}
