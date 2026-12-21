import type { MaterialFilterParams } from "@/features/materials/types"

/**
 * All Academic Materials query keys nest under `["student", "institute-scoped", authId, instituteId]`
 * so `selectInstitute()` and logout automatically cancel and purge them.
 *
 * Signed file URLs are intentionally NOT stored in TanStack Query cache to avoid
 * persisting short-lived authorized links across views or institute switches.
 */
export const materialsQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "materials",
    ] as const,

  list: (
    authId: string | null,
    instituteId: string,
    filters?: MaterialFilterParams
  ) =>
    [
      ...materialsQueryKeys.root(authId, instituteId),
      "list",
      {
        course_id: filters?.course_id ?? null,
        subject_id: filters?.subject_id ?? null,
        batch_id: filters?.batch_id ?? null,
        resource_type: filters?.resource_type ?? null,
        search: filters?.search?.trim() || null,
        limit: filters?.limit ?? 20,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  detail: (
    authId: string | null,
    instituteId: string,
    materialId: string
  ) =>
    [
      ...materialsQueryKeys.root(authId, instituteId),
      "detail",
      materialId,
    ] as const,
} as const
