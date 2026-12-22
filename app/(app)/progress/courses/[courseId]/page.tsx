import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { CoursePerformanceView } from "@/features/progress/components/course-performance-view"

export const instant = false

export const metadata: Metadata = {
  title: "Course Performance — StudentConnect Student Portal",
}

export default async function CoursePerformancePage({
  params,
}: {
  params: Promise<{ courseId: string }>
}) {
  const { courseId } = await params

  return (
    <EntitlementGate
      requiredEntitlement="academic.enabled"
      moduleName="Course Performance"
    >
      <CoursePerformanceView courseId={courseId} />
    </EntitlementGate>
  )
}
