import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { RankingsListView } from "@/features/progress/components/rankings-list-view"

export const instant = false

export const metadata: Metadata = {
  title: "Rankings — StudentConnect Student Portal",
}

export default function RankingsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Rankings"
    >
      <RankingsListView />
    </EntitlementGate>
  )
}
