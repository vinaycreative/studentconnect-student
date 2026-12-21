import type { Metadata } from "next"
import { HomeIcon } from "lucide-react"

import { ModulePlaceholder } from "@/components/common/module-placeholder"

export const instant = false

export const metadata: Metadata = {
  title: "Home — StudentConnect Student Portal",
}

export default function HomeModulePage() {
  return (
    <ModulePlaceholder
      icon={HomeIcon}
      tone="primary"
      title="Student Home"
      description="Your personalized dashboard will appear here once student dashboard services are available."
    />
  )
}
