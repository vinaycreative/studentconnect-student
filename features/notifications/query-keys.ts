import type { NotificationListParams } from "@/features/notifications/types"

/**
 * Notification query keys nest under `["student", "institute-scoped", authId, instituteId]`
 * so switching institutes or logging out immediately cancels and purges cached notifications.
 */
export const notificationsQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "notifications",
    ] as const,

  list: (
    authId: string | null,
    instituteId: string,
    params?: Omit<NotificationListParams, "institute_id">
  ) =>
    [
      ...notificationsQueryKeys.root(authId, instituteId),
      "list",
      {
        category: params?.category ?? null,
        read_status: params?.read_status ?? "all",
        limit: params?.limit ?? 30,
        offset: params?.offset ?? 0,
      },
    ] as const,

  unreadCount: (authId: string | null, instituteId: string) =>
    [
      ...notificationsQueryKeys.root(authId, instituteId),
      "unread-count",
    ] as const,
} as const
