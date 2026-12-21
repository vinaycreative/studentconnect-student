/**
 * Sessions belong to the global `student_auth` identity (not a single institute),
 * so keys nest under `["student", "sessions", authId]` and are cleared on
 * login/logout/session reset via `queryClient.clear()`.
 *
 * Profile and digital ID card queries are institute-scoped and nest under
 * `["student", "institute-scoped", authId, instituteId]` so `selectInstitute()`
 * and logout automatically cancel and purge them (preventing stale or
 * cross-institute credentials from being displayed).
 */
export const profileQueryKeys = {
  sessions: (authId: string | null) =>
    ["student", "sessions", authId ?? "anonymous"] as const,
  instituteRoot: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "profile",
    ] as const,
  profile: (authId: string | null, instituteId: string) =>
    [...profileQueryKeys.instituteRoot(authId, instituteId), "detail"] as const,
  idCard: (authId: string | null, instituteId: string) =>
    [...profileQueryKeys.instituteRoot(authId, instituteId), "id-card"] as const,
} as const
