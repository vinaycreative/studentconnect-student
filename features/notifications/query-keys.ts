import type {
  AnnouncementListParams,
  CommunicationCategory,
  NotificationListParams,
  StudentConsentStatusParams,
} from "@/features/notifications/types"

/**
 * All communication query keys nest under `["student", "institute-scoped", authId, instituteId]`
 * so switching institutes or logging out immediately cancels and purges cached data.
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
        unread_only: params?.unread_only ?? null,
        limit: params?.limit ?? 30,
        offset: params?.offset ?? 0,
      },
    ] as const,

  unreadCount: (
    authId: string | null,
    instituteId: string,
    category?: string
  ) =>
    category
      ? ([
          ...notificationsQueryKeys.root(authId, instituteId),
          "unread-count",
          category,
        ] as const)
      : ([
          ...notificationsQueryKeys.root(authId, instituteId),
          "unread-count",
        ] as const),

  /* Announcements (sibling subtree so notification reads never refetch announcements) */
  announcementsRoot: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "announcements",
    ] as const,

  announcementsList: (
    authId: string | null,
    instituteId: string,
    params?: AnnouncementListParams
  ) =>
    [
      ...notificationsQueryKeys.announcementsRoot(authId, instituteId),
      "list",
      {
        limit: params?.limit ?? 20,
        offset: params?.offset ?? 0,
      },
    ] as const,

  announcementDetail: (
    authId: string | null,
    instituteId: string,
    announcementId: string
  ) =>
    [
      ...notificationsQueryKeys.announcementsRoot(authId, instituteId),
      "detail",
      announcementId,
    ] as const,

  /* Personal preferences & consent (sibling subtree) */
  preferencesRoot: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "communication-preferences",
    ] as const,

  preferences: (authId: string | null, instituteId: string) =>
    [
      ...notificationsQueryKeys.preferencesRoot(authId, instituteId),
      "self",
    ] as const,

  effectivePreferencesRoot: (authId: string | null, instituteId: string) =>
    [
      ...notificationsQueryKeys.preferencesRoot(authId, instituteId),
      "effective",
    ] as const,

  effectivePreferences: (
    authId: string | null,
    instituteId: string,
    category: CommunicationCategory
  ) =>
    [
      ...notificationsQueryKeys.effectivePreferencesRoot(authId, instituteId),
      category,
    ] as const,

  consentStatus: (
    authId: string | null,
    instituteId: string,
    params: StudentConsentStatusParams
  ) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "communication-consent",
      params.channel,
      params.category,
    ] as const,
} as const
