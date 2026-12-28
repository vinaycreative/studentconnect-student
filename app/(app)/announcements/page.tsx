import type { Metadata } from "next"

import { AnnouncementsListView } from "@/features/notifications/components/announcements-list-view"

export const instant = false

export const metadata: Metadata = {
  title: "Announcements — StudentConnect Student Portal",
}

export default function AnnouncementsPage() {
  return <AnnouncementsListView />
}
