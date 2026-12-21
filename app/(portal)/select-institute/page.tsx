import * as React from "react"
import type { Metadata } from "next"
import { Loader2Icon } from "lucide-react"

import { ProtectedRoute } from "@/features/auth"
import { InstituteSelectionView } from "@/features/institutes"

export const metadata: Metadata = {
  title: "Select Institute — StudentConnect Student Portal",
}

export default function SelectInstitutePage() {
  return (
    <ProtectedRoute>
      <React.Suspense
        fallback={
          <div
            className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-sm text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            <Loader2Icon
              className="size-5 animate-spin text-primary"
              aria-hidden="true"
            />
            <span>Loading institutes...</span>
          </div>
        }
      >
        <InstituteSelectionView />
      </React.Suspense>
    </ProtectedRoute>
  )
}
