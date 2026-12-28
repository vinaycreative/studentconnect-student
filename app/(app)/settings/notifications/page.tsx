import type { Metadata } from "next"

import { NotificationPreferencesView } from "@/features/notifications/components/notification-preferences-view"

export const instant = false

export const metadata: Metadata = {
  title: "Notification Preferences — StudentConnect Student Portal",
}

export default function NotificationPreferencesPage() {
  return <NotificationPreferencesView />
}
