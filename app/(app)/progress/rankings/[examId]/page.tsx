import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { LeaderboardView } from "@/features/progress/components/leaderboard-view"

export const instant = false

export const metadata: Metadata = {
  title: "Examination Leaderboard — StudentConnect Student Portal",
}

export default async function ExamLeaderboardPage({
  params,
}: {
  params: Promise<{ examId: string }>
}) {
  const { examId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Rankings"
    >
      <LeaderboardView examId={examId} />
    </EntitlementGate>
  )
}
