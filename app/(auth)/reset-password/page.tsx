import * as React from "react"
import type { Metadata } from "next"

import { AuthShell, ResetPasswordForm } from "@/features/auth"

export const metadata: Metadata = {
  title: "Reset Password — StudentConnect Student Portal",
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

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Reset Password"
      description="Choose a new password for your student account"
      showCard
    >
      <React.Suspense fallback={<FormSkeleton />}>
        <ResetPasswordForm />
      </React.Suspense>
    </AuthShell>
  )
}
