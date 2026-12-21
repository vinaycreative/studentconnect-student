/**
 * All dashboard query keys nest under `["student", "institute-scoped", authId, instituteId]`
 * so `selectInstitute()` and logout automatically cancel and purge them.
 */
export const dashboardQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "dashboard",
    ] as const,
  aggregate: (authId: string | null, instituteId: string) =>
    [...dashboardQueryKeys.root(authId, instituteId), "aggregate"] as const,
  practiceTests: (authId: string | null, instituteId: string) =>
    [...dashboardQueryKeys.root(authId, instituteId), "practice-tests"] as const,
  practiceProgress: (authId: string | null, instituteId: string) =>
    [
      ...dashboardQueryKeys.root(authId, instituteId),
      "practice-progress",
    ] as const,
  notifications: (authId: string | null, instituteId: string) =>
    [...dashboardQueryKeys.root(authId, instituteId), "notifications"] as const,
  notificationUnreadCount: (authId: string | null, instituteId: string) =>
    [
      ...dashboardQueryKeys.root(authId, instituteId),
      "notifications",
      "unread-count",
    ] as const,
} as const
