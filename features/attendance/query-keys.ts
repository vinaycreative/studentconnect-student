import type {
  AttendanceSummaryFilterParams,
  DailyAttendanceFilterParams,
  LectureAttendanceFilterParams,
} from "@/features/attendance/types"

/**
 * All Attendance query keys nest under
 * `["student", "institute-scoped", authId, instituteId]`
 * so `selectInstitute()` and logout automatically cancel and purge them.
 */
export const attendanceQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "attendance",
    ] as const,

  summary: (
    authId: string | null,
    instituteId: string,
    filters?: AttendanceSummaryFilterParams
  ) =>
    [
      ...attendanceQueryKeys.root(authId, instituteId),
      "summary",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
      },
    ] as const,

  daily: (
    authId: string | null,
    instituteId: string,
    filters?: DailyAttendanceFilterParams
  ) =>
    [
      ...attendanceQueryKeys.root(authId, instituteId),
      "daily",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  lectures: (
    authId: string | null,
    instituteId: string,
    filters?: LectureAttendanceFilterParams
  ) =>
    [
      ...attendanceQueryKeys.root(authId, instituteId),
      "lectures",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
        batch_id: filters?.batch_id ?? null,
        subject_id: filters?.subject_id ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,
} as const
