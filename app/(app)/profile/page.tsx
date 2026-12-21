import type { Metadata } from "next"

import { StudentProfileView } from "@/features/profile"

export const instant = false

export const metadata: Metadata = {
  title: "Profile — StudentConnect Student Portal",
}

export default function ProfilePage() {
  return <StudentProfileView />
}
