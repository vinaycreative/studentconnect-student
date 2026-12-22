import type { Metadata } from "next"

import { AchievementDetailView } from "@/features/progress/components/achievement-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Achievement Details — StudentConnect Student Portal",
}

/**
 * Identity-wide achievement detail & consent route (intentionally not wrapped
 * in institute-only `EntitlementGate` so ownership-checked consent withdrawal
 * remains accessible even if an institute membership becomes restricted).
 */
export default async function AchievementDetailPage({
  params,
}: {
  params: Promise<{ achievementId: string }>
}) {
  const { achievementId } = await params
  return <AchievementDetailView achievementId={achievementId} />
}
