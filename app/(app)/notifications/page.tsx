import type { Metadata } from "next"

import { NotificationCenterView } from "@/features/notifications/components/notification-center-view"

export const instant = false

export const metadata: Metadata = {
  title: "Notifications — StudentConnect Student Portal",
}

export default function NotificationsPage() {
  return <NotificationCenterView />
}
