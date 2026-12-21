import type { Metadata } from "next"
import { BookOpenIcon } from "lucide-react"

import { ModulePlaceholder } from "@/components/common/module-placeholder"
import { EntitlementGate } from "@/components/layout"

export const instant = false

export const metadata: Metadata = {
  title: "Learn — StudentConnect Student Portal",
}

export default function LearnPage() {
  return (
    <EntitlementGate requiredEntitlement="academic.enabled" moduleName="Learn">
      <ModulePlaceholder
        icon={BookOpenIcon}
        tone="info"
        title="Learn"
        description="Courses, lecture schedules, attendance, study materials, and assignments will appear here in upcoming releases."
      />
    </EntitlementGate>
  )
}
