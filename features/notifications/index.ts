export {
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
export { AnnouncementDetailView } from "@/features/notifications/components/announcement-detail-view"
export { AnnouncementsListView } from "@/features/notifications/components/announcements-list-view"
export { NotificationBellMenu } from "@/features/notifications/components/notification-bell-menu"
export { NotificationCenterView } from "@/features/notifications/components/notification-center-view"
export { NotificationPreferencesView } from "@/features/notifications/components/notification-preferences-view"
export {
  useCommunicationConsentStatus,
  useCommunicationPreferences,
  useEffectiveCommunicationPreferences,
  useMarkAllReadMutation,
  useMarkNotificationReadMutation,
  useMarkSelectedReadMutation,
  useNotificationUnreadCount,
  useStudentAnnouncementAttachmentUrlMutation,
  useStudentAnnouncementDetail,
  useStudentAnnouncements,
  useStudentNotifications,
  useUpdateCommunicationPreferencesMutation,
} from "@/features/notifications/hooks/use-notifications"
export { notificationsQueryKeys } from "@/features/notifications/query-keys"
export type * from "@/features/notifications/types"
