import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { RewardsAchievementsView } from "@/features/progress/components/rewards-achievements-view"

export const instant = false

export const metadata: Metadata = {
  title: "Rewards & Achievements — StudentConnect Student Portal",
}

export default function RewardsAchievementsPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Rewards & Achievements"
    >
      <RewardsAchievementsView />
    </EntitlementGate>
  )
}
