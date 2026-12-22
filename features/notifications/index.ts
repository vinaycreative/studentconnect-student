export {
  getNotificationUnreadCount,
  getStudentNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markSelectedNotificationsAsRead,
} from "@/features/notifications/api"
export { NotificationBellMenu } from "@/features/notifications/components/notification-bell-menu"
export { NotificationCenterView } from "@/features/notifications/components/notification-center-view"
export {
  useMarkAllReadMutation,
  useMarkNotificationReadMutation,
  useMarkSelectedReadMutation,
  useNotificationUnreadCount,
  useStudentNotifications,
} from "@/features/notifications/hooks/use-notifications"
export { notificationsQueryKeys } from "@/features/notifications/query-keys"
export type * from "@/features/notifications/types"
