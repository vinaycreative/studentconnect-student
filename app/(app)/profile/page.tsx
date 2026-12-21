import type { Metadata } from "next"
import { UserIcon } from "lucide-react"

import { ModulePlaceholder } from "@/components/common/module-placeholder"

export const instant = false

export const metadata: Metadata = {
  title: "Profile — StudentConnect Student Portal",
}

export default function ProfilePage() {
  return (
    <ModulePlaceholder
      icon={UserIcon}
      tone="primary"
      title="Profile"
      description="Your student profile, digital ID card, enrollments, and account settings will appear here in upcoming releases."
    />
  )
}
