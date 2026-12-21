import type { Metadata } from "next"

import { AuthShell, ForgotPasswordForm } from "@/features/auth"

export const metadata: Metadata = {
  title: "Forgot Password — StudentConnect Student Portal",
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot Password?"
      description="Enter your verified email address to receive a reset link"
      showCard
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
