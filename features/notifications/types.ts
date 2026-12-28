import type { z } from "zod"

import type {
  announcementAttachmentSchema,
  announcementListPaginationSchema,
  announcementListParamsSchema,
  announcementPrioritySchema,
  communicationCategorySchema,
  communicationChannelSchema,
  communicationPreferencesPatchSchema,
  communicationPreferencesSchema,
  consentStateSchema,
  effectiveChannelAvailabilitySchema,
  effectiveChannelStatusSchema,
  externalCommunicationChannelSchema,
  notificationPaginationSchema,
  studentAnnouncementDetailSchema,
  studentAnnouncementSchema,
  studentConsentContactSchema,
  studentConsentStatusParamsSchema,
  studentNotificationSchema,
} from "@/features/notifications/schema"

export type StudentNotification = z.infer<typeof studentNotificationSchema>
export type NotificationPagination = z.infer<typeof notificationPaginationSchema>

export type NotificationReadStatusFilter = "all" | "read" | "unread"

export type NotificationListParams = {
  institute_id?: string
  category?: string
  read_status?: NotificationReadStatusFilter
  unread_only?: boolean
  limit?: number
  offset?: number
}

export type NotificationUnreadCountParams = {
  institute_id?: string
  category?: string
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

export type StudentPreferenceCategoryKey =
  | "student"
  | "academic"
  | "attendance"
  | "exam"
  | "fees"
  | "announcement"

/* -------------------------------------------------------------------------- */
/* Announcements                                                              */
/* -------------------------------------------------------------------------- */

export type AnnouncementPriority = z.infer<typeof announcementPrioritySchema>
export type AnnouncementAttachment = z.infer<typeof announcementAttachmentSchema>
export type AnnouncementListPagination = z.infer<
  typeof announcementListPaginationSchema
>
export type StudentAnnouncement = z.infer<typeof studentAnnouncementSchema>
export type StudentAnnouncementDetail = z.infer<
  typeof studentAnnouncementDetailSchema
>
export type AnnouncementListParams = z.infer<typeof announcementListParamsSchema>

export type StudentAnnouncementListData = {
  announcements: StudentAnnouncement[]
  pagination: AnnouncementListPagination
}

export type AnnouncementAttachmentUrlData = {
  url: string
  expires_in_seconds: number
}

/* -------------------------------------------------------------------------- */
/* Personal Communication Preferences & Consent                               */
/* -------------------------------------------------------------------------- */

export type CommunicationChannel = z.infer<typeof communicationChannelSchema>
export type ExternalCommunicationChannel = z.infer<
  typeof externalCommunicationChannelSchema
>
export type CommunicationCategory = z.infer<typeof communicationCategorySchema>
export type CommunicationPreferences = z.infer<
  typeof communicationPreferencesSchema
>
export type CommunicationPreferencesPatch = z.infer<
  typeof communicationPreferencesPatchSchema
>
export type EffectiveChannelStatus = z.infer<
  typeof effectiveChannelStatusSchema
>
export type EffectiveChannelAvailability = z.infer<
  typeof effectiveChannelAvailabilitySchema
>
export type EffectiveCommunicationPreferences = {
  category: CommunicationCategory
  channels: EffectiveChannelAvailability[]
}
export type ConsentState = z.infer<typeof consentStateSchema>
export type StudentConsentContact = z.infer<typeof studentConsentContactSchema>
export type StudentConsentStatusParams = z.infer<
  typeof studentConsentStatusParamsSchema
>
export type StudentConsentStatus = {
  channel: ExternalCommunicationChannel
  category: CommunicationCategory
  contacts: StudentConsentContact[]
}
