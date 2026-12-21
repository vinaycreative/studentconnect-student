export const studentQueryKeys = {
  all: ["student"] as const,
  me: (authId: string | null) =>
    ["student", "me", authId ?? "anonymous"] as const,
  institutes: (authId: string | null) =>
    ["student", "institutes", authId ?? "anonymous"] as const,
  instituteRoot: (authId: string | null, instituteId: string) =>
    ["student", "institute-scoped", authId ?? "anonymous", instituteId] as const,
  instituteContext: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "context",
    ] as const,
} as const
