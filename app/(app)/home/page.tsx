import type { Metadata } from "next"

import { StudentDashboardView } from "@/features/dashboard"

export const instant = false

export const metadata: Metadata = {
  title: "Home — StudentConnect Student Portal",
}

export default function HomeModulePage() {
  return <StudentDashboardView />
}
