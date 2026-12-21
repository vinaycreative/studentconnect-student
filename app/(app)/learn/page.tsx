import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { CourseListView } from "@/features/learn"

export const instant = false

export const metadata: Metadata = {
  title: "My Courses — StudentConnect Student Portal",
}

export default function LearnPage() {
  return (
    <EntitlementGate requiredEntitlement="academic.enabled" moduleName="Learn">
      <CourseListView />
    </EntitlementGate>
  )
}
