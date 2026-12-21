import type { Metadata } from "next"

import { ProtectedRoute } from "@/features/auth"
import { InstituteSelectionView } from "@/features/institutes"

export const metadata: Metadata = {
  title: "Select Institute — StudentConnect Student Portal",
}

export default function SelectInstitutePage() {
  return (
    <ProtectedRoute>
      <InstituteSelectionView />
    </ProtectedRoute>
  )
}
