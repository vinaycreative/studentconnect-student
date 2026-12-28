"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import { dashboardQueryKeys } from "@/features/dashboard/query-keys"
import {
  getCommunicationConsentStatus,
  getCommunicationPreferences,
  getEffectiveCommunicationPreferences,
  getNotificationUnreadCount,
  getStudentAnnouncementAttachmentUrl,
  getStudentAnnouncementDetail,
  getStudentAnnouncements,
  getStudentNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markSelectedNotificationsAsRead,
  updateCommunicationPreferences,
} from "@/features/notifications/api"
import { notificationsQueryKeys } from "@/features/notifications/query-keys"
import type {
  AnnouncementListParams,
  CommunicationCategory,
  CommunicationPreferencesPatch,
  NotificationListParams,
  StudentConsentStatusParams,
} from "@/features/notifications/types"

const NOTIFICATIONS_STALE_TIME = 20_000
const ANNOUNCEMENTS_STALE_TIME = 60_000
const PREFERENCES_STALE_TIME = 60_000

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
  enabled = true,
  category?: string
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? notificationsQueryKeys.unreadCount(authId, instituteId, category)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "notifications",
          "unread-count",
        ],
    queryFn: ({ signal }) =>
      getNotificationUnreadCount(instituteId!, signal, category),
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

/* -------------------------------------------------------------------------- */
/* Announcements (institute-scoped)                                           */
/* -------------------------------------------------------------------------- */

export function useStudentAnnouncements(
  instituteId: string | null | undefined,
  params?: AnnouncementListParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? notificationsQueryKeys.announcementsList(authId, instituteId, params)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "announcements",
          "list",
        ],
    queryFn: ({ signal }) =>
      getStudentAnnouncements(instituteId!, params, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: ANNOUNCEMENTS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAnnouncementDetail(
  instituteId: string | null | undefined,
  announcementId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && announcementId
        ? notificationsQueryKeys.announcementDetail(
            authId,
            instituteId,
            announcementId
          )
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            "none",
            "announcements",
            "detail",
          ],
    queryFn: ({ signal }) =>
      getStudentAnnouncementDetail(instituteId!, announcementId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(announcementId) &&
      enabled,
    staleTime: ANNOUNCEMENTS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAnnouncementAttachmentUrlMutation(
  instituteId: string | null | undefined
) {
  return useMutation({
    mutationFn: (input: { announcementId: string; fileId: string }) => {
      if (!instituteId) {
        return Promise.reject(
          new Error("An active institute is required to access attachments.")
        )
      }
      return getStudentAnnouncementAttachmentUrl(
        instituteId,
        input.announcementId,
        input.fileId
      )
    },
  })
}

/* -------------------------------------------------------------------------- */
/* Personal Communication Preferences & Consent (institute-scoped)            */
/* -------------------------------------------------------------------------- */

export function useCommunicationPreferences(
  instituteId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? notificationsQueryKeys.preferences(authId, instituteId)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "communication-preferences",
          "self",
        ],
    queryFn: ({ signal }) => getCommunicationPreferences(instituteId!, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: PREFERENCES_STALE_TIME,
    retry: 1,
  })
}

export function useUpdateCommunicationPreferencesMutation(
  instituteId: string | null | undefined
) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()

  return useMutation({
    mutationFn: (patch: CommunicationPreferencesPatch) => {
      if (!instituteId) {
        return Promise.reject(
          new Error("An active institute is required to update preferences.")
        )
      }
      return updateCommunicationPreferences(instituteId, patch)
    },
    onSuccess: (updated) => {
      if (!instituteId) return
      queryClient.setQueryData(
        notificationsQueryKeys.preferences(authId, instituteId),
        updated
      )
      void queryClient.invalidateQueries({
        queryKey: notificationsQueryKeys.effectivePreferencesRoot(
          authId,
          instituteId
        ),
      })
    },
  })
}

export function useEffectiveCommunicationPreferences(
  instituteId: string | null | undefined,
  category: CommunicationCategory | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && category
        ? notificationsQueryKeys.effectivePreferences(
            authId,
            instituteId,
            category
          )
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            "none",
            "communication-preferences",
            "effective",
          ],
    queryFn: ({ signal }) =>
      getEffectiveCommunicationPreferences(instituteId!, category!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(category) && enabled,
    staleTime: PREFERENCES_STALE_TIME,
    retry: 1,
  })
}

export function useCommunicationConsentStatus(
  instituteId: string | null | undefined,
  params: StudentConsentStatusParams | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && params
        ? notificationsQueryKeys.consentStatus(authId, instituteId, params)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            "none",
            "communication-consent",
          ],
    queryFn: ({ signal }) =>
      getCommunicationConsentStatus(instituteId!, params!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(params) && enabled,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  })
}
