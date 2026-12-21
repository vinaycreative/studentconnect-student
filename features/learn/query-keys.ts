import type {
  BatchFilterParams,
  HolidayFilterParams,
  ScheduleDateFilterParams,
} from "@/features/learn/types"

/**
 * All Learn module query keys nest under `["student", "institute-scoped", authId, instituteId]`
 * so `selectInstitute()` and logout automatically cancel and purge them.
 */
export const learnQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "learn",
    ] as const,

  courses: (authId: string | null, instituteId: string) =>
    [...learnQueryKeys.root(authId, instituteId), "courses"] as const,

  courseDetail: (authId: string | null, instituteId: string, courseId: string) =>
    [
      ...learnQueryKeys.root(authId, instituteId),
      "courses",
      courseId,
    ] as const,

  batches: (
    authId: string | null,
    instituteId: string,
    filters?: BatchFilterParams
  ) =>
    [
      ...learnQueryKeys.root(authId, instituteId),
      "batches",
      { course_id: filters?.course_id ?? null },
    ] as const,

  batchDetail: (authId: string | null, instituteId: string, batchId: string) =>
    [...learnQueryKeys.root(authId, instituteId), "batches", batchId] as const,

  timetables: (
    authId: string | null,
    instituteId: string,
    params: ScheduleDateFilterParams
  ) =>
    [
      ...learnQueryKeys.root(authId, instituteId),
      "timetables",
      {
        from_date: params.from_date,
        to_date: params.to_date,
        course_id: params.course_id ?? null,
        batch_id: params.batch_id ?? null,
      },
    ] as const,

  lectures: (
    authId: string | null,
    instituteId: string,
    params: ScheduleDateFilterParams
  ) =>
    [
      ...learnQueryKeys.root(authId, instituteId),
      "lectures",
      {
        from_date: params.from_date,
        to_date: params.to_date,
        course_id: params.course_id ?? null,
        batch_id: params.batch_id ?? null,
      },
    ] as const,

  holidays: (
    authId: string | null,
    instituteId: string,
    params?: HolidayFilterParams
  ) =>
    [
      ...learnQueryKeys.root(authId, instituteId),
      "holidays",
      {
        from_date: params?.from_date ?? null,
        to_date: params?.to_date ?? null,
        course_id: params?.course_id ?? null,
      },
    ] as const,
} as const
