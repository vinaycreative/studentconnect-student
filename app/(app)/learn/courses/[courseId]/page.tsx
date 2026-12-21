import type { Metadata } from "next"

import { EntitlementGate } from "@/components/layout"
import { CourseDetailView } from "@/features/learn"

export const instant = false

export const metadata: Metadata = {
  title: "Course Details — StudentConnect Student Portal",
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>
}) {
  const { courseId } = await params

  return (
    <EntitlementGate requiredEntitlement="academic.enabled" moduleName="Learn">
      <CourseDetailView courseId={courseId} />
    </EntitlementGate>
  )
}
