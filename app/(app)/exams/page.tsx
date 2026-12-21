import type { Metadata } from "next"
import { ClipboardListIcon } from "lucide-react"

import { ModulePlaceholder } from "@/components/common/module-placeholder"
import { EntitlementGate } from "@/components/layout"

export const instant = false

export const metadata: Metadata = {
  title: "Exams — StudentConnect Student Portal",
}

export default function ExamsPage() {
  return (
    <EntitlementGate requiredEntitlement="academic.enabled" moduleName="Exams">
      <ModulePlaceholder
        icon={ClipboardListIcon}
        tone="purple"
        title="Exams"
        description="Formal examinations, practice tests, schedules, and official results will appear here in upcoming releases."
      />
    </EntitlementGate>
  )
}
