import * as React from "react"
import type { Metadata } from "next"

import { AuthShell, LoginForm } from "@/features/auth"

export const metadata: Metadata = {
  title: "Sign In — StudentConnect Student Portal",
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

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome Back"
      description="Sign in to your student account"
    >
      <React.Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </React.Suspense>
    </AuthShell>
  )
}
