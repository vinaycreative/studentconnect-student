"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { dashboardQueryKeys } from "@/features/dashboard/query-keys"
import {
  getNotificationUnreadCount,
  getStudentNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markSelectedNotificationsAsRead,
} from "@/features/notifications/api"
import { notificationsQueryKeys } from "@/features/notifications/query-keys"
import type { NotificationListParams } from "@/features/notifications/types"

const NOTIFICATIONS_STALE_TIME = 20_000

export function useStudentNotifications(
  instituteId: string | null | undefined,
  params?: Omit<NotificationListParams, "institute_id">,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? notificationsQueryKeys.list(authId, instituteId, params)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "notifications",
          "list",
        ],
    queryFn: ({ signal }) =>
      getStudentNotifications(
        {
          ...params,
          institute_id: instituteId!,
        },
        signal
      ),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: NOTIFICATIONS_STALE_TIME,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 1,
  })
}

export function useNotificationUnreadCount(
  instituteId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? notificationsQueryKeys.unreadCount(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "notifications",
          "unread-count",
        ],
    queryFn: ({ signal }) => getNotificationUnreadCount(instituteId!, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: NOTIFICATIONS_STALE_TIME,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 1,
  })
}

function useInvalidateAllNotifications(instituteId: string | null | undefined) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()

  return () => {
    if (!instituteId) return
    void queryClient.invalidateQueries({
      queryKey: notificationsQueryKeys.root(authId, instituteId),
    })
    void queryClient.invalidateQueries({
      queryKey: dashboardQueryKeys.notifications(authId, instituteId),
    })
    void queryClient.invalidateQueries({
      queryKey: dashboardQueryKeys.notificationUnreadCount(authId, instituteId),
    })
  }
}

export function useMarkNotificationReadMutation(
  instituteId: string | null | undefined
) {
  const invalidate = useInvalidateAllNotifications(instituteId)
  return useMutation({
    mutationFn: (notificationId: string) =>
      markNotificationAsRead(notificationId, instituteId ?? undefined),
    onSuccess: invalidate,
  })
}

export function useMarkSelectedReadMutation(
  instituteId: string | null | undefined
) {
  const invalidate = useInvalidateAllNotifications(instituteId)
  return useMutation({
    mutationFn: (notificationIds: string[]) =>
      markSelectedNotificationsAsRead(notificationIds, instituteId ?? undefined),
    onSuccess: invalidate,
  })
}

export function useMarkAllReadMutation(
  instituteId: string | null | undefined
) {
  const invalidate = useInvalidateAllNotifications(instituteId)
  return useMutation({
    mutationFn: () => markAllNotificationsAsRead(instituteId ?? undefined),
    onSuccess: invalidate,
  })
}
