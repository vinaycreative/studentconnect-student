/**
 * Sessions belong to the global `student_auth` identity (not a single institute),
 * so keys nest under `["student", "sessions", authId]` and are cleared on
 * login/logout/session reset via `queryClient.clear()`.
 */
export const profileQueryKeys = {
  sessions: (authId: string | null) =>
    ["student", "sessions", authId ?? "anonymous"] as const,
} as const
