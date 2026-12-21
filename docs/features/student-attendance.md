# SP-07 — Student Attendance

**Status:** Implemented (Frontend SP-07 connected to SP-BE-08 student attendance endpoints)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`), SP-06 (`docs/features/courses-batches-schedule.md`)
**API Contract Source:** [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the read-only, mobile-first Student Attendance module integrated under the existing **Learn** navigation section (`academic.enabled` entitlement gated). Daily attendance and lecture attendance remain strictly distinct and use authoritative backend calculations without client-side percentage recombination or inferred absences.

## Routes (all gated by `academic.enabled`, `export const instant = false`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/learn/attendance` | `AttendanceOverviewView` | Distinct authoritative lecture attendance and daily attendance summary cards, status counts (`present`, `late`, `absent`, `excused`), course-wise and subject-wise previews, course & date-range filters. |
| `/learn/attendance/daily` | `DailyAttendanceView` | Monthly Monday-first calendar with distinct indicators for `present`, `late`, `absent`, `excused`, holidays (`useStudentHolidays`), future dates, and unrecorded dates; month navigation; course & date filtering; selected-day check-in/check-out/visit/branch inspector; paginated daily history list. |
| `/learn/attendance/lectures` | `LectureAttendanceView` | Paginated lecture-wise attendance history displaying subject/title, course & batch, faculty, lecture date/time, location, and status. Supports course, batch (incl. historical), subject, and date-range filters. |
| `/learn/attendance/breakdown` | `AttendanceBreakdownView` | Detailed course-wise and subject-wise attendance breakdowns across simultaneous course enrollments, enriched with SP-06 course metadata and enrolled courses without finalized attendance records yet. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/attendance-summary` (optional `from_date`, `to_date`, `course_id`)
- `GET /v1/student/institutes/:instituteId/daily-attendance` (optional `from_date`, `to_date`, `course_id`, `limit` 1–100, `offset` ≥0)
- `GET /v1/student/institutes/:instituteId/lecture-attendance` (optional `from_date`, `to_date`, `course_id`, `batch_id`, `subject_id`, `limit` 1–100, `offset` ≥0)
- Reuses SP-06 `courses`, `courses/:courseId`, and `holidays` hooks (`features/learn/hooks/use-learn-data.ts`).

## Key Contract Notes

- The backend `lecture` projection inside `daily-attendance` and `lecture-attendance` omits `course`, `batch`, and `branch` (those fields sit on the parent attendance record), so `features/attendance/schema.ts` defines `attendanceLectureRefSchema` instead of reusing `dashboardLectureSchema`.
- Neither `daily-attendance` nor `lecture-attendance` accepts a `status` query parameter (strict Zod query validation on backend), so status filtering is intentionally omitted rather than performed misleadingly on a single page.
- Zero attendance eligibility thresholds or warnings are rendered because no institute threshold configuration exists in the backend contract.
- Query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "attendance", ...]` and include all active filters and pagination parameters so institute switching and logout purge stale data automatically.
