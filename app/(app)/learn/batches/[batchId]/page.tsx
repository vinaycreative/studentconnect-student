import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { BatchDetailView } from "@/features/learn"

export const instant = false

export const metadata: Metadata = {
  title: "Batch Details — StudentConnect Student Portal",
}

export default async function BatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>
}) {
  const { batchId } = await params

  return (
    <EntitlementGate requiredEntitlement="academic.enabled" moduleName="Learn">
      <BatchDetailView batchId={batchId} />
    </EntitlementGate>
  )
}
