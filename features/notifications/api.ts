import { http } from "@/lib/http"
import {
  markBulkReadResponseSchema,
  markNotificationReadResponseSchema,
  notificationListResponseSchema,
  notificationUnreadCountResponseSchema,
} from "@/features/notifications/schema"
import type {
  NotificationListData,
  NotificationListParams,
  NotificationUnreadCountData,
} from "@/features/notifications/types"

export async function getStudentNotifications(
  params: NotificationListParams,
  signal?: AbortSignal
): Promise<NotificationListData> {
  const query: Record<string, string | number> = {}
  if (params.institute_id) query.institute_id = params.institute_id
  if (params.category) query.category = params.category
  if (params.read_status) query.read_status = params.read_status
  if (typeof params.limit === "number") query.limit = params.limit
  if (typeof params.offset === "number") query.offset = params.offset

  const response = await http.get("/student/notifications", {
    params: query,
    instituteScoped: false,
    signal,
  })
  const parsed = notificationListResponseSchema.parse(response.data)
  return {
    notifications: parsed.data.notifications,
    pagination: parsed.pagination,
  }
}

export async function getNotificationUnreadCount(
  instituteId?: string,
  signal?: AbortSignal
): Promise<NotificationUnreadCountData> {
  const response = await http.get("/student/notifications/unread-count", {
    params: instituteId ? { institute_id: instituteId } : undefined,
    instituteScoped: false,
    signal,
  })
  return notificationUnreadCountResponseSchema.parse(response.data).data
}

export async function markNotificationAsRead(
  notificationId: string,
  instituteId?: string
): Promise<{ id: string; read_at: string }> {
  const response = await http.patch(
    `/student/notifications/${encodeURIComponent(notificationId)}/read`,
    undefined,
    {
      params: instituteId ? { institute_id: instituteId } : undefined,
      instituteScoped: false,
    }
  )
  return markNotificationReadResponseSchema.parse(response.data).data.notification
}

export async function markSelectedNotificationsAsRead(
  notificationIds: string[],
  instituteId?: string
): Promise<{ updated_count: number }> {
  const response = await http.post(
    "/student/notifications/read",
    {
      notification_ids: notificationIds.slice(0, 100),
      ...(instituteId ? { institute_id: instituteId } : {}),
    },
    { instituteScoped: false }
  )
  return markBulkReadResponseSchema.parse(response.data).data
}

export async function markAllNotificationsAsRead(
  instituteId?: string
): Promise<{ updated_count: number }> {
  const response = await http.post(
    "/student/notifications/read-all",
    undefined,
    {
      params: instituteId ? { institute_id: instituteId } : undefined,
      instituteScoped: false,
    }
  )
  return markBulkReadResponseSchema.parse(response.data).data
}
