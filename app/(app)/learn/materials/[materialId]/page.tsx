import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { MaterialDetailView } from "@/features/materials"

export const instant = false

export const metadata: Metadata = {
  title: "Material Details — StudentConnect Student Portal",
}

export default async function MaterialDetailPage({
  params,
}: {
  params: Promise<{ materialId: string }>
}) {
  const { materialId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Academic Materials"
    >
      <MaterialDetailView materialId={materialId} />
    </EntitlementGate>
  )
}
