import type { Metadata } from "next"
import { BarChart3Icon } from "lucide-react"

import { ModulePlaceholder } from "@/components/common/module-placeholder"
import { EntitlementGate } from "@/components/layout"

export const instant = false

export const metadata: Metadata = {
  title: "Progress — StudentConnect Student Portal",
}

export default function ProgressPage() {
  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Progress"
    >
      <ModulePlaceholder
        icon={BarChart3Icon}
        tone="teal"
        title="Progress"
        description="Official academic performance, rankings, rewards, and achievements will appear here in upcoming releases."
      />
    </EntitlementGate>
  )
}
