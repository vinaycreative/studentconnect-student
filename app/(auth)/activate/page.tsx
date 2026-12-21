import * as React from "react"
import type { Metadata } from "next"

import { ActivateAccountForm, AuthShell } from "@/features/auth"

export const metadata: Metadata = {
  title: "Activate Account — StudentConnect Student Portal",
}

function FormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-12 animate-pulse rounded-xl bg-muted" />
      <div className="h-12 animate-pulse rounded-xl bg-muted" />
      <div className="h-12 animate-pulse rounded-xl bg-muted" />
    </div>
  )
}

export default function ActivatePage() {
  return (
    <AuthShell
      title="Activate Your Account"
      description="Set your password to start using the Student Portal"
      showCard
    >
      <React.Suspense fallback={<FormSkeleton />}>
        <ActivateAccountForm />
      </React.Suspense>
    </AuthShell>
  )
}
