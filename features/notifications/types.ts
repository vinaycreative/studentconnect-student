import type { z } from "zod"

import type {
  notificationPaginationSchema,
  studentNotificationSchema,
} from "@/features/notifications/schema"

export type StudentNotification = z.infer<typeof studentNotificationSchema>
export type NotificationPagination = z.infer<typeof notificationPaginationSchema>

export type NotificationReadStatusFilter = "all" | "read" | "unread"

export type NotificationListParams = {
  institute_id?: string
  category?: string
  read_status?: NotificationReadStatusFilter
  limit?: number
  offset?: number
}

export type NotificationListData = {
  notifications: StudentNotification[]
  pagination: NotificationPagination
}

export type NotificationUnreadCountData = {
  unread_count: number
  institutes: Array<{ institute_id: string; unread_count: number }>
}

export type NotificationDateGroup = {
  label: "Today" | "Yesterday" | "Earlier"
  items: StudentNotification[]
}

export type NotificationActionLink = {
  label: string
  href: string
  secondaryLabel?: string
  secondaryHref?: string
}
