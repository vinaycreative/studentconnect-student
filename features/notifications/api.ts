import { http } from "@/lib/http"
import {
  announcementAttachmentUrlResponseSchema,
  announcementListParamsSchema,
  communicationCategorySchema,
  communicationPreferencesPatchSchema,
  communicationPreferencesResponseSchema,
  effectiveCommunicationPreferencesResponseSchema,
  markBulkReadResponseSchema,
  markNotificationReadResponseSchema,
  notificationListParamsSchema,
  notificationListResponseSchema,
  notificationUnreadCountParamsSchema,
  notificationUnreadCountResponseSchema,
  studentAnnouncementDetailResponseSchema,
  studentAnnouncementsResponseSchema,
  studentConsentStatusParamsSchema,
  studentConsentStatusResponseSchema,
} from "@/features/notifications/schema"
import type {
  AnnouncementAttachmentUrlData,
  AnnouncementListParams,
  CommunicationCategory,
  CommunicationPreferences,
  CommunicationPreferencesPatch,
  EffectiveCommunicationPreferences,
  NotificationListData,
  NotificationListParams,
  NotificationUnreadCountData,
  StudentAnnouncementDetail,
  StudentAnnouncementListData,
  StudentConsentStatus,
  StudentConsentStatusParams,
} from "@/features/notifications/types"

export async function getStudentNotifications(
  params: NotificationListParams,
  signal?: AbortSignal
): Promise<NotificationListData> {
  const validated = notificationListParamsSchema.parse(params)
  const query: Record<string, string | number> = {}
  if (validated.institute_id) query.institute_id = validated.institute_id
  if (validated.category) query.category = validated.category
  if (validated.read_status) query.read_status = validated.read_status
  if (typeof validated.unread_only === "boolean") {
    query.unread_only = validated.unread_only ? "true" : "false"
  }
  if (typeof validated.limit === "number") query.limit = validated.limit
  if (typeof validated.offset === "number") query.offset = validated.offset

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
  signal?: AbortSignal,
  category?: string
): Promise<NotificationUnreadCountData> {
  const validated = notificationUnreadCountParamsSchema.parse({
    ...(instituteId ? { institute_id: instituteId } : {}),
    ...(category ? { category } : {}),
  })
  const query: Record<string, string> = {}
  if (validated.institute_id) query.institute_id = validated.institute_id
  if (validated.category) query.category = validated.category

  const response = await http.get("/student/notifications/unread-count", {
    params: Object.keys(query).length > 0 ? query : undefined,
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

/* -------------------------------------------------------------------------- */
/* Announcements (institute-scoped)                                           */
/* -------------------------------------------------------------------------- */

export async function getStudentAnnouncements(
  instituteId: string,
  params?: AnnouncementListParams,
  signal?: AbortSignal
): Promise<StudentAnnouncementListData> {
  const validated = params ? announcementListParamsSchema.parse(params) : {}
  const query: Record<string, number> = {}
  if (typeof validated.limit === "number") query.limit = validated.limit
  if (typeof validated.offset === "number") query.offset = validated.offset

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/announcements`,
    {
      params: Object.keys(query).length > 0 ? query : undefined,
      instituteId,
      signal,
    }
  )
  return studentAnnouncementsResponseSchema.parse(response.data).data
}

export async function getStudentAnnouncementDetail(
  instituteId: string,
  announcementId: string,
  signal?: AbortSignal
): Promise<StudentAnnouncementDetail> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/announcements/${encodeURIComponent(announcementId)}`,
    {
      instituteId,
      signal,
    }
  )
  return studentAnnouncementDetailResponseSchema.parse(response.data).data
    .announcement
}

export async function getStudentAnnouncementAttachmentUrl(
  instituteId: string,
  announcementId: string,
  fileId: string,
  signal?: AbortSignal
): Promise<AnnouncementAttachmentUrlData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/announcements/${encodeURIComponent(announcementId)}/attachments/${encodeURIComponent(fileId)}`,
    {
      instituteId,
      signal,
    }
  )
  return announcementAttachmentUrlResponseSchema.parse(response.data).data
}

/* -------------------------------------------------------------------------- */
/* Personal Communication Preferences & Consent (institute-scoped)            */
/* -------------------------------------------------------------------------- */

export async function getCommunicationPreferences(
  instituteId: string,
  signal?: AbortSignal
): Promise<CommunicationPreferences> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/communication-preferences`,
    {
      instituteId,
      signal,
    }
  )
  return communicationPreferencesResponseSchema.parse(response.data).data
}

export async function updateCommunicationPreferences(
  instituteId: string,
  patch: CommunicationPreferencesPatch
): Promise<CommunicationPreferences> {
  const validated = communicationPreferencesPatchSchema.parse(patch)
  const response = await http.patch(
    `/student/institutes/${encodeURIComponent(instituteId)}/communication-preferences`,
    validated,
    {
      instituteId,
    }
  )
  return communicationPreferencesResponseSchema.parse(response.data).data
}

export async function getEffectiveCommunicationPreferences(
  instituteId: string,
  category: CommunicationCategory,
  signal?: AbortSignal
): Promise<EffectiveCommunicationPreferences> {
  const validatedCategory = communicationCategorySchema.parse(category)
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/communication-preferences/effective`,
    {
      params: { category: validatedCategory },
      instituteId,
      signal,
    }
  )
  return effectiveCommunicationPreferencesResponseSchema.parse(response.data)
    .data
}

export async function getCommunicationConsentStatus(
  instituteId: string,
  params: StudentConsentStatusParams,
  signal?: AbortSignal
): Promise<StudentConsentStatus> {
  const validated = studentConsentStatusParamsSchema.parse(params)
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/communication-consent`,
    {
      params: {
        channel: validated.channel,
        category: validated.category,
      },
      instituteId,
      signal,
    }
  )
  return studentConsentStatusResponseSchema.parse(response.data).data
}
