import type { Metadata } from "next"

import { ProtectedRoute } from "@/features/auth"
import { ActiveContextView } from "@/features/institutes"

export const metadata: Metadata = {
  title: "Student Portal — StudentConnect",
}

export default function PortalPage() {
  return (
    <ProtectedRoute>
      <ActiveContextView />
    </ProtectedRoute>
  )
}
